import Svg, { Path } from 'react-native-svg';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEISEI, Tab, Tone, TONE_BG } from '../theme';

export type AnimalKind = 'bunny' | 'cat' | 'dog' | 'fox' | 'hamster' | 'owl' | 'bird' | 'fish' | 'pig' | 'crab' | 'sheep';

// 1. 無線柔影版：不再畫硬邊框
export const PixelStepFrame = (_props: { color?: string }) => null;

// 2. 共用暖白柔影容器（16px 柔和中圓角）
export const PixelBox = ({
  children, style, innerStyle
}: {
  children: React.ReactNode; style?: any; innerStyle?: any;
}) => (
  <View style={[{ position: 'relative', borderRadius: 16, backgroundColor: '#FFFFFF' }, HEISEI.shadow, style]}>
    <View style={[{ flex: 1, borderRadius: 16, overflow: 'hidden' }, innerStyle]}>{children}</View>
  </View>
);

// 3. 共用籤紙彈窗（燕麥柔影版，支援點擊空白處關閉）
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
      {/* 點擊背景空白處關閉 */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[ui.paperOuter, { maxWidth, ...(maxHeight ? { maxHeight } : {}) }]}>
        <View style={ui.paperInner}>
          <View style={ui.paperHeader}>
            <Text style={ui.paperSub}>{sub}</Text>
            <Text style={ui.paperLuck}>{title}</Text>
            <View style={[ui.paperTag, tagTone === 'blue' && { backgroundColor: '#F5EFE6' }]}>
              <Text style={[ui.paperTagTxt, tagTone === 'blue' && { color: HEISEI.colors.textMuted }]}>{tag}</Text>
            </View>
          </View>
          {children}
        </View>
      </View>
    </View>
  </Modal>
);

// 4. 共用底部抽屜彈窗（預設 maxHeight 88%，支援下滑手勢與點擊空白處關閉）
export const SheetModal = ({
  visible, onClose, title, children, maxHeight = '88%', bg
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxHeight?: any;
  bg?: string;
}) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // 每次重新開啟時歸零位移
  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.8) {
          Animated.timing(translateY, {
            toValue: 600,
            duration: 180,
            useNativeDriver: true
          }).start(() => onCloseRef.current());
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 6,
            useNativeDriver: true
          }).start();
        }
      }
    })
  ).current;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={ui.sheetOverlay}>
        {/* 點擊背景空白處關閉 */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          style={[
            ui.quickSheet,
            maxHeight ? { maxHeight } : null,
            bg ? { backgroundColor: bg } : null,
            { transform: [{ translateY }] }
          ]}
        >
          {/* 頂部抓取區：擴大觸控熱區方便手指下滑 */}
          <View {...panResponder.panHandlers} style={ui.grabberArea}>
            <View style={ui.grabber} />
            {title && (
              <View style={[ui.row, { marginTop: 6 }]}>
                <Text style={ui.modalTitle}>{title}</Text>
                <Pressable onPress={onClose} style={ui.closeBtn}><Text style={ui.sub}>關閉</Text></Pressable>
              </View>
            )}
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

// 5. 共用置中卡片彈窗（支援點擊空白處關閉）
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
      {/* 點擊背景空白處關閉 */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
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

// 6. 淺燕麥奶白背景
export const HeiseiBackdrop = () => (
  <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: HEISEI.colors.bg }]} />
);

// 7. 暖白柔影卡片
export const PastelCard = ({ children, style, tone = 'cream' }: { children: React.ReactNode; style?: any; tone?: Tone }) => {
  const { width, flex, marginBottom, marginTop, marginHorizontal, alignSelf, ...innerStyle } = StyleSheet.flatten(style) || {};
  return (
    <PixelBox style={{ width, flex, marginBottom, marginTop, marginHorizontal, alignSelf }} innerStyle={[{ backgroundColor: TONE_BG[tone] }, innerStyle]}>
      {children}
    </PixelBox>
  );
};

// 8. 柔和圓角按鈕（濃郁深焙咖啡棕主按鈕 / 淺燕麥次按鈕）
export const CandyButton = ({
  label, onPress, tone = 'yellow', small = false, disabled = false, style
}: {
  label: string; onPress: () => void; tone?: Tone; small?: boolean; disabled?: boolean; style?: any;
}) => {
  const isPrimary = tone === 'yellow' || tone === 'melon';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        ui.candyBtn,
        small && ui.candyBtnSmall,
        {
          backgroundColor: isPrimary ? HEISEI.colors.ink : '#EFE8DC',
          opacity: disabled ? 0.5 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }]
        },
        style
      ]}
    >
      <Text style={[ui.candyBtnText, small && { fontSize: 13 }, { color: isPrimary ? '#FFFFFF' : HEISEI.colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
};

// 9. 導覽列圖示
export const NavGlyph = ({ id, active }: { id: Tab; active: boolean }) => {
  const color = active ? HEISEI.colors.ink : '#A89888';
  const iconMap: Record<Tab, keyof typeof Ionicons.glyphMap> = {
    dashboard: active ? 'home' : 'home-outline',
    products: active ? 'grid' : 'grid-outline',
    stats: active ? 'ribbon' : 'ribbon-outline',
    records: active ? 'chatbubbles' : 'chatbubbles-outline',
    profile: active ? 'person' : 'person-outline'
  };
  return <Ionicons name={iconMap[id]} size={25} color={color} />;
};

// 10. 柔影搜尋列（已補上 onFocus / onBlur 支援熱門搜尋展開）
export const SearchPill = ({
  value, onChangeText, placeholder, onFocus, onBlur
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  onFocus?: () => void;
  onBlur?: () => void;
}) => (
  <View style={[ui.searchPill, HEISEI.shadow]}>
    <Ionicons name="search-outline" size={17} color={HEISEI.colors.textMuted} />
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#A89888"
      onFocus={onFocus}
      onBlur={onBlur}
      style={ui.searchInput}
    />
    {!!value && (
      <Pressable onPress={() => onChangeText('')}>
        <Text style={{ color: HEISEI.colors.textMuted, fontSize: 12, fontWeight: '600' }}>清除</Text>
      </Pressable>
    )}
  </View>
);

// 11. 復古兔子電玩機（保持原本可愛圓眼表情）
const ANIMAL_ICON: Record<AnimalKind, keyof typeof Ionicons.glyphMap> = {
  bunny: 'sparkles-outline',
  cat: 'star-outline',
  dog: 'shield-checkmark-outline',
  fox: 'flame-outline',
  hamster: 'heart-outline',
  owl: 'eye-outline',
  bird: 'paper-plane-outline',
  fish: 'water-outline',
  pig: 'albums-outline',
  crab: 'ribbon-outline',
  sheep: 'cloud-outline'
};

export const TamagotchiDevice = ({
  animal = 'bunny',
  scale = 1,
  dim = false,
  hasAlert = false
}: {
  tone?: Tone;
  animal?: AnimalKind;
  scale?: number;
  dim?: boolean;
  mood?: 'idle' | 'happy';
  hasAlert?: boolean;
}) => {
  const isBunny = animal === 'bunny';
  return (
    <View
      style={{
        width: 72 * scale,
        height: 82 * scale,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: dim ? 0.4 : 1
      }}
    >
      {/* 頂部掛繩環 */}
      <View
        style={{
          width: 16 * scale,
          height: 8 * scale,
          borderTopLeftRadius: 8 * scale,
          borderTopRightRadius: 8 * scale,
          borderWidth: 2.5 * scale,
          borderBottomWidth: 0,
          borderColor: HEISEI.colors.ink,
          marginBottom: -2 * scale
        }}
      />
      {/* 電玩機本體外殼 */}
      <View
        style={{
          width: 66 * scale,
          height: 70 * scale,
          borderRadius: 24 * scale,
          backgroundColor: '#E5D3BE',
          borderWidth: 2 * scale,
          borderColor: '#C4AA8D',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 5 * scale,
          paddingBottom: 6 * scale,
          ...HEISEI.shadow
        }}
      >
        {/* 內嵌液晶螢幕 */}
        <View
          style={{
            width: 44 * scale,
            height: 36 * scale,
            borderRadius: 8 * scale,
            backgroundColor: '#FAF5EE',
            borderWidth: 1.5 * scale,
            borderColor: '#B59B7E',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative'
          }}
        >
          {/* 有到期商品時，螢幕右上角亮起磚紅提醒點 */}
          {hasAlert && (
            <View
              style={{
                position: 'absolute',
                top: 3 * scale,
                right: 3 * scale,
                width: 6 * scale,
                height: 6 * scale,
                borderRadius: 3 * scale,
                backgroundColor: HEISEI.colors.danger
              }}
            />
          )}

          {isBunny ? (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              {/* 兔耳朵 */}
              <View style={{ flexDirection: 'row', gap: 6 * scale, marginBottom: -2 * scale }}>
                <View style={{ width: 5 * scale, height: 11 * scale, borderRadius: 3 * scale, backgroundColor: HEISEI.colors.ink }} />
                <View style={{ width: 5 * scale, height: 11 * scale, borderRadius: 3 * scale, backgroundColor: HEISEI.colors.ink }} />
              </View>
              {/* 經典兔臉圓眼（保持原本表情） */}
              <View
                style={{
                  width: 22 * scale,
                  height: 15 * scale,
                  borderRadius: 9 * scale,
                  backgroundColor: HEISEI.colors.ink,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 5 * scale
                }}
              >
                <View style={{ width: 3 * scale, height: 3 * scale, borderRadius: 2 * scale, backgroundColor: '#FAF5EE' }} />
                <View style={{ width: 3 * scale, height: 3 * scale, borderRadius: 2 * scale, backgroundColor: '#FAF5EE' }} />
              </View>
            </View>
          ) : (
            <Ionicons name={ANIMAL_ICON[animal]} size={20 * scale} color={HEISEI.colors.ink} />
          )}
        </View>

        {/* 下方三顆經典小按鍵 */}
        <View style={{ flexDirection: 'row', gap: 7 * scale, marginTop: 6 * scale }}>
          <View style={{ width: 6 * scale, height: 6 * scale, borderRadius: 3 * scale, backgroundColor: HEISEI.colors.ink }} />
          <View style={{ width: 6 * scale, height: 6 * scale, borderRadius: 3 * scale, backgroundColor: '#8A6F56' }} />
          <View style={{ width: 6 * scale, height: 6 * scale, borderRadius: 3 * scale, backgroundColor: HEISEI.colors.ink }} />
        </View>
      </View>
    </View>
  );
};

// 12. 首頁簽到與經驗進度卡片（對話泡泡加上 right: 16 防止溢出）
export const TamagotchiWidget = ({
  lv,
  title,
  exp,
  checked,
  expiryCount = 0,
  streak = 1,
  onCheckIn,
  onPet
}: {
  lv: number;
  title: string;
  exp: number;
  checked: boolean;
  expiryCount?: number;
  streak?: number;
  onCheckIn: () => void;
  onPet?: () => void;
}) => {
  let shortLine = '今天打卡了嗎？';
  if (expiryCount > 0) {
    shortLine = `有 ${expiryCount} 件快到期囉！`;
  } else if (checked) {
    shortLine = '今天狀態超棒～';
  }

  return (
    <View style={{ position: 'relative', marginTop: 26, marginBottom: 14 }}>
      {/* 跳脫卡片外框的簡潔圓角對話框 */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -22,
          left: 44,
          right: 16,
          zIndex: 10,
          alignItems: 'flex-start'
        }}
      >
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderWidth: 1,
            borderColor: '#E6DBD0',
            ...HEISEI.shadow
          }}
        >
          <Text style={{ fontSize: 12, color: HEISEI.colors.ink, fontWeight: '600', letterSpacing: 0.2 }}>
            {shortLine}
          </Text>
        </View>

        {/* 帶無縫細邊框的雙層小三角尾巴（指向兔子） */}
        <View style={{ marginLeft: 18, marginTop: -1, position: 'relative' }}>
          <View
            style={{
              width: 0,
              height: 0,
              borderLeftWidth: 7,
              borderRightWidth: 7,
              borderTopWidth: 8,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderTopColor: '#E6DBD0'
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: -1.5,
              left: 1,
              width: 0,
              height: 0,
              borderLeftWidth: 6,
              borderRightWidth: 6,
              borderTopWidth: 7,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderTopColor: '#FFFFFF'
            }}
          />
        </View>
      </View>

      {/* 原本的白色柔影卡片 */}
      <PastelCard tone="cream" style={[ui.tamaWrap, { marginBottom: 0 }]}>
        <Pressable
          onPress={onPet}
          style={({ pressed }) => [pressed && { transform: [{ scale: 0.92 }], opacity: 0.9 }]}
        >
          <TamagotchiDevice
            animal="bunny"
            scale={0.95}
            hasAlert={expiryCount > 0}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          <View style={ui.row}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
              <Text style={ui.title}>Lv.{lv} {title}</Text>
              {streak > 0 && (
                <View style={{ backgroundColor: '#F3ECE2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
                  <Text style={{ fontSize: 11, color: HEISEI.colors.ink, fontWeight: '600' }}>連續 {streak} 天</Text>
                </View>
              )}
            </View>
            <Text style={ui.expTxt}>{exp % 100} / 100</Text>
          </View>

          <View style={ui.barTrack}>
            <View style={[ui.barFill, { width: `${exp % 100}%` }]} />
          </View>

          <View style={{ alignItems: 'flex-end', marginTop: 12 }}>
            <CandyButton
              small
              tone={checked ? 'cream' : 'yellow'}
              label={checked ? '今日已簽到' : '每日簽到 +20'}
              onPress={onCheckIn}
            />
          </View>
        </View>
      </PastelCard>
    </View>
  );
};

const ui = StyleSheet.create({
  candyBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  candyBtnSmall: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12 },
  candyBtnText: { fontSize: 15, fontWeight: '600', letterSpacing: 0.4 },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 14
  },
  searchInput: { flex: 1, color: HEISEI.colors.text, fontSize: 15, fontWeight: '400', padding: 0 },
  omikujiOverlay: { flex: 1, backgroundColor: 'rgba(62, 50, 40, 0.35)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  paperOuter: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 10, ...HEISEI.shadow },
  paperInner: { borderRadius: 14, paddingVertical: 22, paddingHorizontal: 20, backgroundColor: '#FAF5EE' },
  paperHeader: { alignItems: 'center', borderBottomWidth: 1, borderColor: '#E8DFD1', paddingBottom: 14, marginBottom: 14 },
  paperSub: { fontSize: 11, color: '#9E8D7C', letterSpacing: 2, fontWeight: '500' },
  paperLuck: { fontSize: 26, fontWeight: '700', color: HEISEI.colors.ink, marginVertical: 6, letterSpacing: 4 },
  paperTag: { backgroundColor: '#EFE8DC', paddingVertical: 4, paddingHorizontal: 14, borderRadius: 12 },
  paperTagTxt: { color: HEISEI.colors.textMuted, fontSize: 12, fontWeight: '500' },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(62, 50, 40, 0.32)', justifyContent: 'flex-end' },
  quickSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 30 },
  grabberArea: { paddingTop: 10, paddingBottom: 10 },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#DFD4C4', alignSelf: 'center' },
  centerCard: { width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, ...HEISEI.shadow },
  modalTitle: { fontSize: 19, color: HEISEI.colors.text, fontWeight: '600' },
  closeBtn: { paddingVertical: 6, paddingHorizontal: 10 },
  tamaWrap: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, color: HEISEI.colors.text, fontWeight: '600' },
  sub: { fontSize: 13, color: HEISEI.colors.textMuted, fontWeight: '400' },
  expTxt: { fontSize: 13, color: HEISEI.colors.textMuted, fontWeight: '500' },
  barTrack: { height: 6, backgroundColor: '#EDE5D8', borderRadius: 3, overflow: 'hidden', marginTop: 10 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.ink, borderRadius: 3 }
});
