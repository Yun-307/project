import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEISEI, PX, Tab, Tone, TONE_BG } from '../theme';

export type AnimalKind = 'bunny' | 'cat' | 'dog' | 'fox' | 'hamster' | 'owl' | 'bird' | 'fish' | 'pig' | 'crab' | 'sheep';

// 1. 像素階梯邊框
export const PixelStepFrame = ({ color = HEISEI.colors.border }: { color?: string }) => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={{ position: 'absolute', top: 0, left: PX * 2, right: PX * 2, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', bottom: 0, left: PX * 2, right: PX * 2, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', left: 0, top: PX * 2, bottom: PX * 2, width: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', right: 0, top: PX * 2, bottom: PX * 2, width: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', top: PX, left: PX, width: PX, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', top: PX, right: PX, width: PX, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', bottom: PX, left: PX, width: PX, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', bottom: PX, right: PX, width: PX, height: PX, backgroundColor: color }} />
  </View>
);

// 2. 共用像素邊框容器（取代重複的 Outer + Inner + PixelStepFrame）
export const PixelBox = ({
  children, style, innerStyle
}: {
  children: React.ReactNode; style?: any; innerStyle?: any;
}) => (
  <View style={[{ position: 'relative' }, HEISEI.shadow, style]}>
    <View style={[{ flex: 1, margin: PX, borderRadius: 6 }, innerStyle]}>{children}</View>
    <PixelStepFrame />
  </View>
);

// 3. 共用御神籤虛線籤紙彈窗
export const OraclePaperModal = ({
  visible, onClose, sub, title, tag, tagTone = 'green', children, maxWidth = 340, maxHeight
}: {
  visible: boolean;
  onClose: () => void;
  sub: string;
  title: string;
  tag: string;
  tagTone?: 'green' | 'blue';
  children: React.ReactNode;
  maxWidth?: number;
  maxHeight?: any;
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={ui.omikujiOverlay}>
      <View style={[ui.paperOuter, { maxWidth, ...(maxHeight ? { maxHeight } : {}) }]}>
        <View style={ui.paperInner}>
          <View style={ui.paperHeader}>
            <Text style={ui.paperSub}>{sub}</Text>
            <Text style={ui.paperLuck}>{title}</Text>
            <View style={[ui.paperTag, tagTone === 'blue' && { backgroundColor: '#F1F8FA', borderColor: '#CBE0E6' }]}>
              <Text style={[ui.paperTagTxt, tagTone === 'blue' && { color: '#5D8D9C' }]}>{tag}</Text>
            </View>
          </View>
          {children}
        </View>
      </View>
    </View>
  </Modal>
);

// 4. 共用底部抽屜彈窗
export const SheetModal = ({
  visible, onClose, title, children, maxHeight, bg
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxHeight?: any;
  bg?: string;
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={ui.sheetOverlay}>
      <View style={[ui.quickSheet, maxHeight ? { maxHeight } : null, bg ? { backgroundColor: bg } : null]}>
        <View style={ui.grabber} />
        {title && (
          <View style={ui.row}>
            <Text style={ui.modalTitle}>{title}</Text>
            <Pressable onPress={onClose} style={ui.closeBtn}><Text style={ui.sub}>關閉</Text></Pressable>
          </View>
        )}
        {children}
      </View>
    </View>
  </Modal>
);

// 5. 共用置中卡片彈窗
export const CenterModal = ({
  visible, onClose, title, children, rightLabel = '關閉'
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  rightLabel?: string;
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={ui.omikujiOverlay}>
      <View style={ui.centerCard}>
        <View style={ui.row}>
          <Text style={ui.modalTitle}>{title}</Text>
          <Pressable onPress={onClose} style={ui.closeBtn}><Text style={ui.sub}>{rightLabel}</Text></Pressable>
        </View>
        {children}
      </View>
    </View>
  </Modal>
);

// 6. 平成復古粉彩背景
export const HeiseiBackdrop = () => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '42%', backgroundColor: HEISEI.colors.bg }} />
    <View style={{ position: 'absolute', top: '34%', left: 0, right: 0, height: '38%', backgroundColor: HEISEI.colors.bgMid, opacity: 0.85 }} />
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '42%', backgroundColor: HEISEI.colors.bgSoft, opacity: 0.9 }} />
    <View style={{ position: 'absolute', top: 90, left: -30, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(246, 180, 200, 0.22)' }} />
    <View style={{ position: 'absolute', top: 240, right: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(226, 200, 251, 0.24)' }} />
    <View style={{ position: 'absolute', bottom: 140, left: -20, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(248, 234, 150, 0.24)' }} />
  </View>
);

// 7. 粉彩玻璃卡片
export const PastelCard = ({ children, style, tone = 'cream' }: { children: React.ReactNode; style?: any; tone?: Tone }) => {
  const { width, flex, marginBottom, marginTop, marginHorizontal, alignSelf, ...innerStyle } = StyleSheet.flatten(style) || {};
  return (
    <PixelBox style={{ width, flex, marginBottom, marginTop, marginHorizontal, alignSelf }} innerStyle={[{ backgroundColor: TONE_BG[tone] }, innerStyle]}>
      {children}
    </PixelBox>
  );
};

// 8. 糖果膠囊按鈕
export const CandyButton = ({
  label, onPress, tone = 'melon', small = false, disabled = false, style
}: {
  label: string; onPress: () => void; tone?: Tone; small?: boolean; disabled?: boolean; style?: any;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      ui.candyBtn,
      small && ui.candyBtnSmall,
      { backgroundColor: HEISEI.colors[tone], opacity: disabled ? 0.6 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
      style
    ]}
  >
    <Text style={[ui.candyBtnText, small && { fontSize: 11 }]}>{label}</Text>
  </Pressable>
);

// 9. 導覽列向量圖示
export const NavGlyph = ({ id, active }: { id: Tab; active: boolean }) => {
  const color = active ? HEISEI.colors.text : HEISEI.colors.cream;
  const iconMap: Record<Tab, keyof typeof Ionicons.glyphMap> = {
    dashboard: active ? 'home' : 'home-outline',
    products: active ? 'grid' : 'grid-outline',
    stats: active ? 'ribbon' : 'ribbon-outline',
    records: active ? 'chatbubbles' : 'chatbubbles-outline',
    profile: active ? 'person' : 'person-outline'
  };
  return <Ionicons name={iconMap[id]} size={22} color={color} />;
};

// 10. 共用搜尋膠囊列
export const SearchPill = ({
  value, onChangeText, placeholder
}: {
  value: string; onChangeText: (t: string) => void; placeholder: string;
}) => (
  <View style={ui.searchPill}>
    <Ionicons name="search" size={16} color={HEISEI.colors.text} />
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={HEISEI.colors.textMuted}
      style={ui.searchInput}
    />
    {!!value && (
      <Pressable onPress={() => onChangeText('')}>
        <Text style={{ color: HEISEI.colors.textMuted, fontSize: 11, fontWeight: '800' }}>清除</Text>
      </Pressable>
    )}
  </View>
);

// 11. 電子雞螢幕內的像素小動物（精簡 Eyes 共用元件）
const Eyes = ({ gap = 6, mt = 4 }: { gap?: number; mt?: number }) => (
  <View style={{ flexDirection: 'row', gap, marginTop: mt }}>
    <View style={ui.eye} />
    <View style={ui.eye} />
  </View>
);

const ScreenAnimal = ({ animal }: { animal: AnimalKind }) => {
  const ink = HEISEI.colors.text;

  if (animal === 'cat') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: -3 }}>
          <View style={[ui.triEar, { backgroundColor: '#F6E7C1', borderColor: ink }]} />
          <View style={[ui.triEar, { backgroundColor: '#F6E7C1', borderColor: ink }]} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F6E7C1', width: 24, height: 17 }]}>
          <Eyes gap={7} />
          <View style={{ width: 3, height: 2, borderRadius: 1, backgroundColor: '#F29AB0', marginTop: 1 }} />
          <View style={{ position: 'absolute', left: -3, top: 8, width: 5, height: 1, backgroundColor: ink }} />
          <View style={{ position: 'absolute', right: -3, top: 8, width: 5, height: 1, backgroundColor: ink }} />
        </View>
      </View>
    );
  }

  if (animal === 'dog') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={[ui.petHead, { backgroundColor: '#E8C59E', width: 23, height: 18 }]}>
          <View style={{ position: 'absolute', left: -4, top: 2, width: 5, height: 11, borderRadius: 3, backgroundColor: '#B58456', borderWidth: 1, borderColor: ink }} />
          <View style={{ position: 'absolute', right: -4, top: 2, width: 5, height: 11, borderRadius: 3, backgroundColor: '#B58456', borderWidth: 1, borderColor: ink }} />
          <Eyes gap={6} mt={5} />
          <View style={{ width: 4, height: 3, borderRadius: 2, backgroundColor: ink, marginTop: 1 }} />
        </View>
      </View>
    );
  }

  if (animal === 'fox') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: -3 }}>
          <View style={[ui.triEar, { backgroundColor: '#F59B56', borderColor: ink }]} />
          <View style={[ui.triEar, { backgroundColor: '#F59B56', borderColor: ink }]} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F59B56', width: 24, height: 17, overflow: 'hidden' }]}>
          <View style={{ position: 'absolute', bottom: -2, left: -2, width: 10, height: 8, borderRadius: 4, backgroundColor: '#FFFDF7' }} />
          <View style={{ position: 'absolute', bottom: -2, right: -2, width: 10, height: 8, borderRadius: 4, backgroundColor: '#FFFDF7' }} />
          <Eyes gap={7} />
          <View style={{ width: 3, height: 2.5, borderRadius: 2, backgroundColor: ink, marginTop: 2 }} />
        </View>
      </View>
    );
  }

  if (animal === 'hamster') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 11, marginBottom: -4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F6C28B', borderWidth: 1, borderColor: ink }} />
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F6C28B', borderWidth: 1, borderColor: ink }} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F6C28B', width: 26, height: 17, borderRadius: 10 }]}>
          <Eyes gap={7} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 }}>
            <View style={{ width: 4, height: 3, borderRadius: 2, backgroundColor: '#F79EB1' }} />
            <View style={{ width: 2.5, height: 2, borderRadius: 1, backgroundColor: HEISEI.colors.danger }} />
            <View style={{ width: 4, height: 3, borderRadius: 2, backgroundColor: '#F79EB1' }} />
          </View>
        </View>
      </View>
    );
  }

  if (animal === 'owl') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={[ui.petHead, { backgroundColor: '#B8A2D6', width: 23, height: 20, borderRadius: 10 }]}>
          <View style={{ flexDirection: 'row', gap: 2, marginTop: 3 }}>
            {[0, 1].map(i => (
              <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: ink, alignItems: 'center', justifyContent: 'center' }}>
                <View style={ui.eye} />
              </View>
            ))}
          </View>
          <View style={{ width: 4, height: 4, backgroundColor: '#F4C64E', transform: [{ rotate: '45deg' }], marginTop: -1 }} />
        </View>
      </View>
    );
  }

  if (animal === 'bird') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 5, height: 4, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: '#8ED6EE', borderWidth: 1, borderColor: ink, marginBottom: -2 }} />
        <View style={[ui.petHead, { backgroundColor: '#8ED6EE', width: 22, height: 18, borderRadius: 11 }]}>
          <Eyes gap={6} />
          <View style={{ width: 5, height: 3.5, borderRadius: 2, backgroundColor: '#F4C64E', borderWidth: 0.8, borderColor: ink, marginTop: 1 }} />
        </View>
      </View>
    );
  }

  if (animal === 'fish') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={[ui.petHead, { backgroundColor: '#7CCCE5', width: 22, height: 16, borderRadius: 9, flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 5 }]}>
          <View style={[ui.eye, { marginTop: 5 }]} />
        </View>
        <View style={{ width: 7, height: 10, backgroundColor: '#7CCCE5', borderWidth: 1, borderColor: ink, borderTopRightRadius: 4, borderBottomRightRadius: 4, marginLeft: -2 }} />
      </View>
    );
  }

  if (animal === 'pig') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: -3 }}>
          <View style={{ width: 6, height: 5, borderRadius: 2, backgroundColor: '#F7B2C4', borderWidth: 1, borderColor: ink, transform: [{ rotate: '-18deg' }] }} />
          <View style={{ width: 6, height: 5, borderRadius: 2, backgroundColor: '#F7B2C4', borderWidth: 1, borderColor: ink, transform: [{ rotate: '18deg' }] }} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F7B2C4', width: 24, height: 18, borderRadius: 10 }]}>
          <Eyes gap={7} mt={3} />
          <View style={{ width: 9, height: 6, borderRadius: 3, backgroundColor: '#F28AA6', borderWidth: 0.8, borderColor: ink, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 1 }}>
            <View style={{ width: 1.5, height: 2, backgroundColor: ink }} />
            <View style={{ width: 1.5, height: 2, backgroundColor: ink }} />
          </View>
        </View>
      </View>
    );
  }

  if (animal === 'crab') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: -2 }}>
          <View style={{ width: 3, height: 5, backgroundColor: '#F27D72', borderWidth: 0.8, borderColor: ink }} />
          <View style={{ width: 3, height: 5, backgroundColor: '#F27D72', borderWidth: 0.8, borderColor: ink }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F27D72', borderWidth: 1, borderColor: ink, marginRight: -2 }} />
          <View style={[ui.petHead, { backgroundColor: '#F27D72', width: 22, height: 14, borderRadius: 8 }]}>
            <Eyes gap={6} />
          </View>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F27D72', borderWidth: 1, borderColor: ink, marginLeft: -2 }} />
        </View>
      </View>
    );
  }

  if (animal === 'sheep') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 24, height: 7, borderRadius: 4, backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: ink, marginBottom: -3, zIndex: 2 }} />
        <View style={[ui.petHead, { backgroundColor: '#F5E4D3', width: 22, height: 16, borderRadius: 9 }]}>
          <Eyes gap={6} mt={5} />
          <View style={{ width: 3, height: 2, borderRadius: 1, backgroundColor: '#E59AA8', marginTop: 1 }} />
        </View>
      </View>
    );
  }

  // 預設：小兔精靈 (bunny)
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <View style={ui.bunnyEar} />
        <View style={ui.bunnyEar} />
      </View>
      <View style={[ui.petHead, { backgroundColor: HEISEI.colors.peach, width: 22, height: 16, marginTop: -2 }]}>
        <Eyes gap={6} />
        <View style={{ width: 3, height: 2, borderRadius: 1, backgroundColor: HEISEI.colors.danger, marginTop: 1 }} />
      </View>
    </View>
  );
};

// 12. 電子雞掌機本體（像素風版）
export const TamagotchiDevice = ({
  tone = 'pink', animal = 'bunny', scale = 1, dim = false
}: {
  tone?: Tone; animal?: AnimalKind; scale?: number; dim?: boolean;
}) => (
  <View style={{ width: 72 * scale, height: 82 * scale, alignItems: 'center', justifyContent: 'center', opacity: dim ? 0.45 : 1 }}>
    <PixelBox
      style={{ width: 72, height: 82, transform: [{ scale }] }}
      innerStyle={[ui.tamaInner, { backgroundColor: HEISEI.colors[tone] }]}
    >
      <View style={ui.tamaLoop} />
      <View style={ui.tamaScreen}>
        <ScreenAnimal animal={animal} />
        <PixelStepFrame />
      </View>
      <View style={{ flexDirection: 'row', gap: 5, marginTop: 6 }}>
        {(['yellow', 'sky', 'melon'] as const).map(c => (
          <View key={c} style={[ui.tamaBtnDot, { backgroundColor: HEISEI.colors[c] }]} />
        ))}
      </View>
    </PixelBox>
  </View>
);

// 13. 電子雞精靈小工具（首頁）
export const TamagotchiWidget = ({
  lv, title, exp, checked, onCheckIn
}: {
  lv: number; title: string; exp: number; checked: boolean; onCheckIn: () => void;
}) => (
  <PastelCard tone="cream" style={ui.tamaWrap}>
    <TamagotchiDevice tone="pink" animal="bunny" scale={1} />
    <View style={{ flex: 1 }}>
      <View style={ui.row}>
        <Text style={ui.title}>Lv.{lv} {title}</Text>
        <View style={ui.creamPill}><Text style={{ color: HEISEI.colors.text, fontSize: 10, fontWeight: '800' }}>{exp % 100}/100</Text></View>
      </View>
      <Text style={[ui.sub, { marginTop: 2 }]}>Good Luck // 美妝精靈育成中</Text>
      <View style={ui.barTrack}><View style={[ui.barFill, { width: `${exp % 100}%` }]} /></View>
      <View style={{ alignItems: 'flex-end', marginTop: 9 }}>
        <CandyButton small tone={checked ? 'cream' : 'melon'} label={checked ? '今日已餵養' : '每日簽到 +20'} onPress={onCheckIn} />
      </View>
    </View>
  </PastelCard>
);

const ui = StyleSheet.create({
  candyBtn: {
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    ...HEISEI.shadow
  },
  candyBtnSmall: { paddingVertical: 7, paddingHorizontal: 13 },
  candyBtnText: { fontSize: 13, fontWeight: '800', color: HEISEI.colors.text },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 253, 247, 0.86)',
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginBottom: 10,
    ...HEISEI.shadow
  },
  searchInput: { flex: 1, color: HEISEI.colors.text, fontSize: 13, fontWeight: '700', padding: 0 },
  omikujiOverlay: { flex: 1, backgroundColor: 'rgba(84, 142, 154, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  paperOuter: { width: '100%', backgroundColor: '#FFFDF7', borderRadius: 28, borderWidth: 3, borderColor: '#FFF', padding: 8, ...HEISEI.shadow },
  paperInner: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#BCE0E6', borderRadius: 22, paddingVertical: 18, paddingHorizontal: 16, backgroundColor: 'rgba(255, 255, 255, 0.78)' },
  paperHeader: { alignItems: 'center', borderBottomWidth: 2, borderStyle: 'dashed', borderColor: '#D3ECEF', paddingBottom: 12, marginBottom: 10 },
  paperSub: { fontSize: 10, color: '#6BB4C1', letterSpacing: 2, fontWeight: '700' },
  paperLuck: { fontSize: 26, fontWeight: '800', color: '#E3788B', marginVertical: 4, letterSpacing: 4 },
  paperTag: { backgroundColor: '#E9F7EC', borderWidth: 1.5, borderColor: '#BEE5B3', paddingVertical: 3, paddingHorizontal: 12, borderRadius: 14 },
  paperTagTxt: { color: '#5D9C4B', fontSize: 11, fontWeight: '700' },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(46, 98, 115, 0.35)', justifyContent: 'flex-end' },
  quickSheet: { backgroundColor: HEISEI.colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 2.5, borderColor: HEISEI.colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 26 },
  grabber: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#D2E4E9', alignSelf: 'center', marginBottom: 10 },
  centerCard: { width: '100%', maxWidth: 375, backgroundColor: HEISEI.colors.cream, borderRadius: 28, borderWidth: 3, borderColor: '#FFF', padding: 22, ...HEISEI.shadow },
  modalTitle: { fontSize: 18, color: HEISEI.colors.text, fontWeight: '800' },
  closeBtn: { backgroundColor: '#E6F5F8', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10 },
  tamaWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginBottom: 14 },
  tamaInner: { borderRadius: 4, alignItems: 'center', justifyContent: 'center', padding: 5, paddingTop: 7 },
  tamaLoop: { position: 'absolute', top: -4, width: 14, height: 6, backgroundColor: '#FFFDF7', borderWidth: PX, borderColor: HEISEI.colors.border },
  tamaScreen: { width: 48, height: 42, borderRadius: 2, backgroundColor: '#E8F4E5', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: PX },
  tamaBtnDot: { width: 9, height: 9, borderRadius: 1, borderWidth: 2, borderColor: HEISEI.colors.border },
  petHead: { borderRadius: 9, borderWidth: 1, borderColor: HEISEI.colors.text, alignItems: 'center' },
  triEar: { width: 6, height: 6, borderTopLeftRadius: 2, borderTopRightRadius: 2, borderWidth: 1, transform: [{ rotate: '45deg' }] },
  bunnyEar: { width: 5, height: 11, borderRadius: 3, backgroundColor: HEISEI.colors.peach, borderWidth: 1, borderColor: HEISEI.colors.text },
  eye: { width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: HEISEI.colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 4 },
  title: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '800' },
  sub: { fontSize: 11, color: HEISEI.colors.textMuted, fontWeight: '600' },
  creamPill: { backgroundColor: HEISEI.colors.cream, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  barTrack: { height: 11, backgroundColor: HEISEI.colors.cream, borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: HEISEI.colors.border, overflow: 'hidden', marginTop: 7 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.melon, borderRadius: HEISEI.radius.pill }
});