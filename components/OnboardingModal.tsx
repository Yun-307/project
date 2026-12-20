import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEISEI } from '../theme';

type Step = {
  step: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  tagline?: string;
};

const STEPS: Step[] = [
  {
    step: 'STEP 01',
    icon: 'sparkles-outline',
    title: '歡迎來到 NOVERDUE',
    body: '專屬於你的化妝櫃管理空間！無論是彩妝或保養品，都能在這裡整理歸檔、追蹤效期，隨時掌握每件單品的狀態。',
    tagline: '讓每一份喜愛，都不被時間遺忘。',
  },
  {
    step: 'STEP 02',
    icon: 'calendar-outline',
    title: '一鍵建檔，效期不漏接',
    body: '點擊右上角「＋」快速新增單品，記錄品牌、色調、收納分區與日曆效期。系統會自動提醒 30 天內即將到期的產品，讓你安心用到最後一刻！',
  },
  {
    step: 'STEP 03',
    icon: 'ribbon-outline',
    title: '靈籤推薦與小兔養成',
    body: '每天簽到陪伴小兔精靈升級、解鎖成就徽章！出門前沒有靈感嗎？來抽一支「靈籤」吧！依據當天的天氣與場合，為你推薦最適合的妝容與單品。',
  },
  {
    step: 'STEP 04',
    icon: 'chatbubbles-outline',
    title: '匿名實測社群牆',
    body: '以膚質作為專屬標籤，匿名分享真實的用後心得。不論是空瓶愛用品還是踩雷經驗，都能在這裡互相交流，一起找出真正適合自己的蜜糖！',
  },
];

export const OnboardingModal = ({
  visible,
  onDone,
}: {
  visible: boolean;
  onDone: () => void;
}) => {
  const [idx, setIdx] = useState(0);
  const current = STEPS[idx];
  const isFirst = idx === 0;
  const isLast = idx === STEPS.length - 1;

  const handleClose = () => {
    setIdx(0);
    onDone();
  };

  const handleNext = () => {
    if (isLast) {
      handleClose();
    } else {
      setIdx((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) setIdx((prev) => prev - 1);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={s.overlay}>
        {/* 點擊背景空白處關閉 */}
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        <View style={s.card}>
          {/* 頂部步驟標籤與跳過按鈕 */}
          <View style={s.topRow}>
            <View style={s.stepPill}>
              <Text style={s.stepTxt}>{current.step}</Text>
            </View>
            <Pressable onPress={handleClose} hitSlop={8}>
              <Text style={s.skipTxt}>跳過</Text>
            </Pressable>
          </View>

          {/* 圖示圓框 */}
          <View style={s.iconWrap}>
            <Ionicons name={current.icon} size={34} color={HEISEI.colors.ink} />
          </View>

          {/* 標題與內文 */}
          <Text style={s.title}>{current.title}</Text>
          <Text style={s.body}>{current.body}</Text>
          {!!current.tagline && (
            <Text style={s.tagline}>{current.tagline}</Text>
          )}

          {/* 進度點點 */}
          <View style={s.dotsRow}>
            {STEPS.map((_, i) => (
              <View
                key={i}
                style={[s.dot, i === idx && s.dotActive]}
              />
            ))}
          </View>

          {/* 底部按鈕列 */}
          <View style={s.btnRow}>
            {!isFirst ? (
              <Pressable onPress={handlePrev} style={s.btnPrev}>
                <Text style={s.btnPrevTxt}>上一步</Text>
              </Pressable>
            ) : (
              <View style={{ flex: 1 }} />
            )}
            <Pressable onPress={handleNext} style={s.btnNext}>
              <Text style={s.btnNextTxt}>{isLast ? '開始使用' : '下一步'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(62, 50, 40, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    ...HEISEI.shadow,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  stepPill: {
    backgroundColor: '#F3ECE2',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  stepTxt: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: HEISEI.colors.ink,
  },
  skipTxt: {
    fontSize: 13,
    fontWeight: '500',
    color: HEISEI.colors.textMuted,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#FAF5EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: HEISEI.colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: HEISEI.colors.textMuted,
    textAlign: 'center',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 13,
    fontStyle: 'italic',
    color: HEISEI.colors.ink,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    marginBottom: 20,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5DBD0',
  },
  dotActive: {
    width: 20,
    backgroundColor: HEISEI.colors.ink,
  },
  btnRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  btnPrev: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#EFE8DC',
    alignItems: 'center',
  },
  btnPrevTxt: {
    fontSize: 14,
    fontWeight: '600',
    color: HEISEI.colors.text,
  },
  btnNext: {
    flex: 1.4,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: HEISEI.colors.ink,
    alignItems: 'center',
  },
  btnNextTxt: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});