import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HEISEI, Product, TempKey } from '../theme';
import { OraclePaperModal } from './HeiseiUI';

const OCCASIONS = [
  { val: 'work', label: '上班通勤' },
  { val: 'date', label: '浪漫約會' },
  { val: 'hangout', label: '朋友出遊' },
  { val: 'chill', label: '慵懶宅家' }
];

const TEMPS: { val: TempKey; label: string; preferTone: '暖色調' | '冷色調' }[] = [
  { val: 'cold', label: '15度以下', preferTone: '暖色調' },
  { val: 'cool', label: '16 - 22度', preferTone: '暖色調' },
  { val: 'warm', label: '23 - 28度', preferTone: '冷色調' },
  { val: 'hot', label: '29度以上', preferTone: '冷色調' }
];

const OUTFITS: Record<TempKey, { palette: { name: string; hex: string; role: string }[]; tip: string }> = {
  cold: {
    palette: [
      { name: '美拉德焦糖棕', hex: '#9C6B43', role: '主色調' },
      { name: '燕麥暖奶白', hex: '#F5ECE2', role: '內搭襯色' },
      { name: '復古漿果紅', hex: '#B3535C', role: '配件點綴' }
    ],
    tip: '低溫適合層次疊穿。建議以燕麥白高領針織打底，外搭焦糖棕毛呢外套，用漿果紅色配件提亮氣色。'
  },
  cool: {
    palette: [
      { name: '溫柔霧霾粉', hex: '#E5B8C2', role: '主色調' },
      { name: '靜謐海鹽灰', hex: '#B8C2C7', role: '下身平衡' },
      { name: '珍珠米白', hex: '#FFFDF7', role: '鞋履飾品' }
    ],
    tip: '微涼天氣適合針織開襟衫或西裝外套。霧霾粉搭配中性灰能中和甜膩感，知性又顯白。'
  },
  warm: {
    palette: [
      { name: '幸運草薄荷綠', hex: '#A5D696', role: '主色調' },
      { name: '奶油亞麻白', hex: '#FAF4E8', role: '下身裙裝' },
      { name: '淺木蜜桃駝', hex: '#DFBD99', role: '編織皮件' }
    ],
    tip: '舒適溫暖的氣溫，推薦選擇透氣棉麻或垂墜感襯衫，粉彩綠色系能帶來清爽的視覺感。'
  },
  hot: {
    palette: [
      { name: '蘇打薄荷藍', hex: '#8CCCE0', role: '主色調' },
      { name: '純淨雲朵白', hex: '#FFFFFF', role: '主體搭配' },
      { name: '碎銀光澤', hex: '#D8E0E5', role: '金屬飾品' }
    ],
    tip: '高溫日以輕薄純棉、天絲無袖或短袖為主，蘇打藍白配色自帶清涼感，搭配銀飾更顯俐落。'
  }
};

const LUCKS = [
  { luck: '大吉', poem: '好運如同蘇打汽水裡的氣泡般湧現，今天的色彩搭配將為你帶來滿滿好人緣。' },
  { luck: '中吉', poem: '溫柔而輕快的步調，細節裡的粉彩質感會讓身邊的人忍不住多看你一眼。' },
  { luck: '吉', poem: '恰到好處的鬆弛感，順著今天的直覺出門，所有小事都會順利展開。' }
];

const STICK_NUMS = ['第壹番', '第柒番', '第拾參番', '第貳拾壹番'];

export const DailyOmikuji = ({
  cosmetics, onOpenProduct, onGoAdd
}: {
  cosmetics: Product[];
  onOpenProduct: (p: Product) => void;
  onGoAdd: () => void;
}) => {
  const [stage, setStage] = useState<'closed' | 'select' | 'shake' | 'paper'>('closed');
  const [occ, setOcc] = useState('work');
  const [temp, setTemp] = useState<TempKey>('cool');
  const [stickNum, setStickNum] = useState('第壹番');
  const [result, setResult] = useState<{
    luck: string;
    poem: string;
    contextTag: string;
    outfit: { palette: { name: string; hex: string; role: string }[]; tip: string };
    makeup: Product[];
  } | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers(); // 元件卸載時清除
  }, []);

  const lidAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const stickAnim = useRef(new Animated.Value(0)).current;

  const pickBest = (category: string) => {
    const candidates = cosmetics.filter(c => c.category === category);
    if (!candidates.length) return null;
    const targetTone = TEMPS.find(t => t.val === temp)?.preferTone || '暖色調';
    return [...candidates].sort((a, b) => {
      const scoreA = (a.tone === targetTone ? 2 : 0) + (a.rating || 0) * 0.2 + Math.random() * 0.5;
      const scoreB = (b.tone === targetTone ? 2 : 0) + (b.rating || 0) * 0.2 + Math.random() * 0.5;
      return scoreB - scoreA;
    })[0];
  };

  const handlePressIn = () => Animated.spring(lidAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();
  const handlePressOut = () => Animated.spring(lidAnim, { toValue: 0, friction: 6, useNativeDriver: true }).start();

  const handleDraw = () => {
    clearAllTimers();
    setStage('shake');
    shakeAnim.setValue(0);
    stickAnim.setValue(0);

    Animated.sequence([
      Animated.loop(
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 1, duration: 95, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -1, duration: 95, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 95, useNativeDriver: true })
        ]),
        { iterations: 3 }
      ),
      Animated.spring(stickAnim, { toValue: -62, friction: 6, useNativeDriver: true })
    ]).start();

    const t1 = setTimeout(() => {
      setStickNum(STICK_NUMS[Math.floor(Math.random() * STICK_NUMS.length)]);
    }, 1050);

    const t2 = setTimeout(() => {
      const luckObj = LUCKS[Math.floor(Math.random() * LUCKS.length)];
      const occLabel = OCCASIONS.find(o => o.val === occ)?.label;
      const tempLabel = TEMPS.find(t => t.val === temp)?.label;
      const picked = ['口紅', '腮紅', '粉底液', '眼影盤']
        .map(cat => pickBest(cat))
        .filter((x): x is Product => Boolean(x))
        .slice(0, 3);

      setResult({ ...luckObj, contextTag: `${occLabel} / ${tempLabel}`, outfit: OUTFITS[temp], makeup: picked });
      setStage('paper');
    }, 1850);

    timersRef.current = [t1, t2];
  };

  const lidRotate = lidAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-14deg'] });
  const lidX = lidAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const lidY = lidAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const boxRotate = shakeAnim.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const boxY = shakeAnim.interpolate({ inputRange: [-1, 0, 1], outputRange: [-10, 0, 2] });

  return (
    <>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => setStage('select')}
        style={({ pressed }) => [om.eggBtn, pressed && { transform: [{ scale: 0.95 }] }]}
      >
        <View style={om.eggVisual}>
          <View style={om.yolkOval}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F6AE72' }} />
            <View style={{ position: 'absolute', left: 10, top: 14, width: 5, height: 5, borderRadius: 3, backgroundColor: '#F2A2B4' }} />
            <View style={{ position: 'absolute', right: 10, top: 13, width: 5, height: 5, borderRadius: 3, backgroundColor: '#9ED670' }} />
          </View>
          <Animated.View style={[om.eggTopWrap, { transform: [{ rotate: lidRotate }, { translateX: lidX }, { translateY: lidY }] }]}>
            <View style={om.eggTopShell}>
              <View style={[om.shellSpot, { top: 14, left: 22, width: 8, height: 8, backgroundColor: '#E9F7EC' }]} />
              <View style={[om.shellSpot, { top: 20, right: 20, width: 6, height: 6, backgroundColor: '#FDE5D0' }]} />
            </View>
            <View style={om.zigRow}>
              {[0, 1, 2, 3, 4].map(i => <View key={i} style={[om.toothDown, i % 2 === 1 && { marginTop: -3 }]} />)}
            </View>
          </Animated.View>
          <View style={om.eggBotWrap}>
            <View style={[om.zigRow, { zIndex: 2, marginBottom: -6 }]}>
              {[0, 1, 2, 3, 4].map(i => <View key={i} style={[om.toothUp, i % 2 === 0 && { marginTop: -2 }]} />)}
            </View>
            <View style={om.eggBotShell}>
              <View style={[om.shellSpot, { top: 18, left: 16, width: 9, height: 9, backgroundColor: '#FDE5D0' }]} />
              <View style={[om.shellSpot, { top: 14, right: 16, width: 7, height: 7, backgroundColor: '#E3F3F6' }]} />
              <View style={[om.shellSpot, { bottom: 10, left: 38, width: 6, height: 6, backgroundColor: '#FCE4EC' }]} />
            </View>
          </View>
        </View>
        <View style={om.eggBtnLabel}><Text style={om.eggBtnLabelTxt}>妝容籤</Text></View>
      </Pressable>

      {/* 條件選擇與搖籤動畫 */}
      <Modal visible={stage === 'select' || stage === 'shake'} transparent animationType="fade" onRequestClose={() => { clearAllTimers(); setStage('closed'); }}>
        <View style={om.overlay}>
          {stage === 'select' ? (
            <View style={om.selectCard}>
              <View style={om.selectHeader}>
                <Text style={om.selectTitle}>設定今日條件</Text>
                <Pressable onPress={() => setStage('closed')} style={om.closeBtn}>
                  <Text style={om.closeBtnTxt}>取消</Text>
                </Pressable>
              </View>
              <Text style={om.sectionLabel}>今天要去哪裡</Text>
              <View style={om.chipGroup}>
                {OCCASIONS.map(o => (
                  <Pressable key={o.val} onPress={() => setOcc(o.val)} style={[om.chip, occ === o.val && om.chipActive]}>
                    <Text style={[om.chipTxt, occ === o.val && om.chipTxtActive]}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={om.sectionLabel}>今天體感溫度</Text>
              <View style={om.chipGroup}>
                {TEMPS.map(t => (
                  <Pressable key={t.val} onPress={() => setTemp(t.val)} style={[om.chip, temp === t.val && om.chipActive]}>
                    <Text style={[om.chipTxt, temp === t.val && om.chipTxtActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={handleDraw} style={om.confirmBtn}><Text style={om.confirmBtnTxt}>開始求籤</Text></Pressable>
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <View style={om.boxWrapper}>
                <Animated.View style={[om.woodenStick, { transform: [{ translateY: stickAnim }] }]}>
                  <Text style={om.stickTxt}>{stickNum}</Text>
                </Animated.View>
                <Animated.View style={[om.cylinder, { transform: [{ rotate: boxRotate }, { translateY: boxY }] }]}>
                  <View style={om.cylinderTop} />
                  <View style={om.cylinderLabel}><Text style={om.cylinderTxt}>御{'\n'}神{'\n'}籤</Text></View>
                </Animated.View>
              </View>
              <View style={om.shakerHint}><Text style={om.shakerHintTxt}>正在為你匹配今日靈感</Text></View>
            </View>
          )}
        </View>
      </Modal>

      {/* 抽籤結果（共用 OraclePaperModal） */}
      {result && (
        <OraclePaperModal
          visible={stage === 'paper'}
          onClose={() => setStage('closed')}
          sub="NOVERDUE DAILY ORACLE"
          title={result.luck}
          tag={result.contextTag}
          maxWidth={365}
          maxHeight="90%"
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={om.poemBox}><Text style={om.poemTxt}>{result.poem}</Text></View>

            <View style={{ marginBottom: 16 }}>
              <View style={om.blockTitleRow}>
                <View style={om.blockDot} />
                <Text style={om.blockTitle}>今日幸運穿搭色票</Text>
              </View>
              <View style={om.paletteRow}>
                {result.outfit.palette.map(sw => (
                  <View key={sw.name} style={om.swatchItem}>
                    <View style={[om.swatchCircle, { backgroundColor: sw.hex }]} />
                    <Text style={om.swatchName}>{sw.name}</Text>
                    <Text style={om.swatchRole}>{sw.role}</Text>
                  </View>
                ))}
              </View>
              <View style={om.outfitTip}><Text style={om.outfitTipTxt}>{result.outfit.tip}</Text></View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <View style={om.blockTitleRow}>
                <View style={om.blockDot} />
                <Text style={om.blockTitle}>化妝包欽點單品</Text>
              </View>
              {result.makeup.length ? (
                result.makeup.map(m => (
                  <Pressable key={m.id} onPress={() => { setStage('closed'); onOpenProduct(m); }} style={om.makeupCard}>
                    {m.photo ? (
                      <Image source={{ uri: m.photo }} style={om.makeupPill} />
                    ) : (
                      <View style={[om.makeupPill, { backgroundColor: m.tone === '冷色調' ? '#E2C8FB' : '#F6B4C8', alignItems: 'center', justifyContent: 'center' }]}>
                        <Text style={{ color: '#2E6273', fontWeight: '800', fontSize: 11 }}>{m.brand.slice(0, 2).toUpperCase()}</Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={om.makeupCat}>今日欽點{m.category} / {m.tone}</Text>
                      <Text style={om.makeupName}>{m.brand} {m.name}</Text>
                      <View style={om.makeupTex}>
                        <Text style={om.makeupTexTxt}>收納：{m.zone}{m.expiry ? ` / 效期 ${m.expiry}` : ''}</Text>
                      </View>
                    </View>
                  </Pressable>
                ))
              ) : (
                <Pressable onPress={() => { setStage('closed'); onGoAdd(); }} style={om.emptyMakeup}>
                  <Text style={{ color: '#5D8D9C', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                    目前化妝櫃裡還沒有使用中的單品{'\n'}點擊這裡前往新增第一件化妝品
                  </Text>
                </Pressable>
              )}
            </View>

            <View style={om.paperActions}>
              <Pressable onPress={() => setStage('select')} style={om.btnSub}>
                <Text style={om.btnSubTxt}>重新選擇條件</Text>
              </Pressable>
              <Pressable onPress={() => setStage('closed')} style={om.btnMain}>
                <Text style={om.btnMainTxt}>收下今日靈感</Text>
              </Pressable>
            </View>
          </ScrollView>
        </OraclePaperModal>
      )}
    </>
  );
};

const om = StyleSheet.create({
  eggBtn: { alignSelf: 'center', alignItems: 'center', gap: 10, padding: 8 },
  eggVisual: { width: 112, height: 120, alignItems: 'center', justifyContent: 'center', ...HEISEI.shadow },
  yolkOval: { position: 'absolute', top: 43, width: 58, height: 34, borderRadius: 29, backgroundColor: '#FFF3B0', alignItems: 'center', justifyContent: 'center' },
  eggTopWrap: { alignItems: 'center', zIndex: 3, marginBottom: -4 },
  eggTopShell: { width: 72, height: 42, backgroundColor: '#FFFDF7', borderTopLeftRadius: 38, borderTopRightRadius: 38, borderWidth: 3, borderBottomWidth: 0, borderColor: '#F6AE72', overflow: 'hidden' },
  eggBotWrap: { alignItems: 'center', zIndex: 2 },
  eggBotShell: { width: 76, height: 48, backgroundColor: '#FFFDF7', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, borderWidth: 3, borderTopWidth: 0, borderColor: '#F6AE72', overflow: 'hidden' },
  zigRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  toothDown: { width: 13, height: 9, backgroundColor: '#FFFDF7', borderBottomWidth: 2.5, borderRightWidth: 2.5, borderColor: '#F6AE72', transform: [{ rotate: '45deg' }], marginTop: -5 },
  toothUp: { width: 13, height: 9, backgroundColor: '#FFFDF7', borderTopWidth: 2.5, borderLeftWidth: 2.5, borderColor: '#F6AE72', transform: [{ rotate: '45deg' }] },
  shellSpot: { position: 'absolute', borderRadius: 6 },
  eggBtnLabel: { backgroundColor: '#FDE5D0', borderWidth: 2, borderColor: '#FFF', paddingVertical: 5, paddingHorizontal: 16, borderRadius: 16, ...HEISEI.shadow },
  eggBtnLabelTxt: { fontSize: 14, fontWeight: '800', color: '#C77434', letterSpacing: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(84, 142, 154, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  selectCard: { width: '100%', maxWidth: 375, backgroundColor: '#FFFDF7', borderRadius: 30, borderWidth: 3, borderColor: '#FFF', padding: 24, ...HEISEI.shadow },
  selectHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  selectTitle: { fontSize: 17, fontWeight: '800', color: '#5496A4' },
  closeBtn: { backgroundColor: '#E6F5F8', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10 },
  closeBtnTxt: { fontSize: 12, fontWeight: '700', color: '#7C8D96' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#4B5B63', marginBottom: 10 },
  chipGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 18 },
  chip: { width: '48%', backgroundColor: '#F1F8FA', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, paddingVertical: 11, paddingHorizontal: 12, alignItems: 'center' },
  chipActive: { backgroundColor: '#FDE5D0', borderColor: '#F6AE72' },
  chipTxt: { fontSize: 13, fontWeight: '700', color: '#4B5B63' },
  chipTxtActive: { color: '#C77434' },
  confirmBtn: { width: '100%', backgroundColor: '#F6AE72', borderWidth: 2.5, borderColor: '#FFF', borderRadius: 22, padding: 14, alignItems: 'center', ...HEISEI.shadow },
  confirmBtnTxt: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  boxWrapper: { width: 120, height: 210, alignItems: 'center', justifyContent: 'flex-end' },
  woodenStick: { position: 'absolute', top: 32, width: 18, height: 112, backgroundColor: '#FFF9EB', borderWidth: 2, borderColor: '#F0C68E', borderTopLeftRadius: 8, borderTopRightRadius: 8, alignItems: 'center', paddingTop: 10 },
  stickTxt: { fontSize: 10, fontWeight: '700', color: '#E07A8C', lineHeight: 13, textAlign: 'center' },
  cylinder: { width: 90, height: 168, backgroundColor: '#F7C794', borderRadius: 22, borderWidth: 3, borderColor: '#FFF', zIndex: 2, alignItems: 'center', justifyContent: 'center', ...HEISEI.shadow },
  cylinderTop: { position: 'absolute', top: -6, width: 72, height: 11, backgroundColor: '#C98249', borderRadius: 99, borderWidth: 2, borderColor: '#FFF' },
  cylinderLabel: { backgroundColor: '#FFFDF7', borderWidth: 2, borderColor: '#F2A2B4', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8 },
  cylinderTxt: { fontWeight: '700', fontSize: 15, color: '#DF7589', lineHeight: 20, textAlign: 'center' },
  shakerHint: { backgroundColor: 'rgba(123, 194, 206, 0.88)', borderWidth: 2, borderColor: '#FFF', paddingVertical: 6, paddingHorizontal: 18, borderRadius: 20, marginTop: 22 },
  shakerHintTxt: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  poemBox: { backgroundColor: '#FFF7EB', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, marginBottom: 16, borderWidth: 1.5, borderColor: '#FBE0BD' },
  poemTxt: { fontSize: 13, textAlign: 'center', lineHeight: 20, color: '#4B5B63' },
  blockTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  blockDot: { width: 8, height: 8, backgroundColor: '#9ED670', borderRadius: 4 },
  blockTitle: { fontSize: 14, fontWeight: '700', color: '#5496A4' },
  paletteRow: { flexDirection: 'row', gap: 10, backgroundColor: '#FFF', borderWidth: 2, borderColor: '#E3F3F6', paddingVertical: 12, paddingHorizontal: 10, borderRadius: 18 },
  swatchItem: { flex: 1, alignItems: 'center' },
  swatchCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 2.5, borderColor: '#FFF', marginBottom: 6, ...HEISEI.shadow },
  swatchName: { fontSize: 11, fontWeight: '700', color: '#4B5B63', textAlign: 'center' },
  swatchRole: { fontSize: 10, color: '#7C8D96' },
  outfitTip: { backgroundColor: '#F4FAFB', paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, marginTop: 8 },
  outfitTipTxt: { fontSize: 12, lineHeight: 18, color: '#4B5B63' },
  makeupCard: { backgroundColor: '#FFF', borderWidth: 2, borderColor: '#FCE4EC', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  makeupPill: { width: 38, height: 38, borderRadius: 14, borderWidth: 2, borderColor: '#FFF', ...HEISEI.shadow },
  makeupCat: { fontSize: 10, color: '#DF7589', fontWeight: '700' },
  makeupName: { fontSize: 13, fontWeight: '700', color: '#4B5B63', marginVertical: 2 },
  makeupTex: { backgroundColor: '#EEF8EA', paddingVertical: 2, paddingHorizontal: 8, borderRadius: 8, alignSelf: 'flex-start' },
  makeupTexTxt: { fontSize: 11, color: '#6B8E5E', fontWeight: '700' },
  emptyMakeup: { backgroundColor: '#F4FAFB', borderWidth: 2, borderStyle: 'dashed', borderColor: '#BCE0E6', borderRadius: 18, padding: 14 },
  paperActions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  btnSub: { flex: 1, padding: 11, borderRadius: 16, borderWidth: 2, borderColor: '#FFF', backgroundColor: '#E4F3F6', alignItems: 'center' },
  btnSubTxt: { fontSize: 13, fontWeight: '700', color: '#5496A4' },
  btnMain: { flex: 1, padding: 11, borderRadius: 16, borderWidth: 2, borderColor: '#FFF', backgroundColor: '#F6AE72', alignItems: 'center' },
  btnMainTxt: { fontSize: 13, fontWeight: '700', color: '#FFF' }
});