import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEISEI, PX } from '../theme';
import { CandyButton, PixelStepFrame } from './HeiseiUI';

const GUIDE_STEPS = [
  {
    badge: 'STEP 01',
    icon: 'sparkles' as const,
    bg: HEISEI.colors.yellow,
    title: '歡迎來到 NOVERDUE',
    desc: '專為美妝控打造的平成復古化妝櫃！幫你管理手邊每一件彩妝與保養品的效期，再也不怕過期浪費。'
  },
  {
    badge: 'STEP 02',
    icon: 'add-circle' as const,
    bg: HEISEI.colors.melon,
    title: '一鍵建檔與效期提醒',
    desc: '點擊右上角「+」即可拍照記錄品牌、色調與收納區域。系統會自動幫你盯緊 30 天內即將到期的單品。'
  },
  {
    badge: 'STEP 03',
    icon: 'egg' as const,
    bg: HEISEI.colors.pink,
    title: '每日妝容籤與精靈養成',
    desc: '每天簽到餵養小兔精靈、收集空瓶成就徽章！出門前還能搖一搖「妝容籤」，直接從化妝包欽點今日配色。'
  },
  {
    badge: 'STEP 04',
    icon: 'chatbubbles' as const,
    bg: HEISEI.colors.lilac,
    title: '匿名實測社群牆',
    desc: '用你的膚質代表身分，與大家分享真實使用心得、避雷或推坑好物！'
  }
];

export const OnboardingModal = ({ visible, onDone }: { visible: boolean; onDone: () => void }) => {
  const [step, setStep] = useState(0);
  const current = GUIDE_STEPS[step];
  const isLast = step === GUIDE_STEPS.length - 1;

  const handleClose = () => {
    setStep(0);
    onDone();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={ob.overlay}>
        <View style={[ob.cardOuter, HEISEI.shadow]}>
          <View style={ob.cardInner}>
            <View style={ob.topRow}>
              <View style={ob.stepBadge}>
                <Text style={ob.stepBadgeTxt}>{current.badge}</Text>
              </View>
              <Pressable onPress={handleClose} style={ob.skipBtn}>
                <Text style={ob.skipTxt}>跳過引導</Text>
              </Pressable>
            </View>

            <View style={[ob.iconCircle, { backgroundColor: current.bg }]}>
              <Ionicons name={current.icon} size={38} color={HEISEI.colors.text} />
            </View>

            <Text style={ob.title}>{current.title}</Text>
            <Text style={ob.desc}>{current.desc}</Text>

            <View style={ob.dotsRow}>
              {GUIDE_STEPS.map((_, idx) => (
                <View key={idx} style={[ob.dot, idx === step && ob.dotActive]} />
              ))}
            </View>

            <View style={ob.btnRow}>
              {step > 0 && (
                <CandyButton tone="cream" label="上一步" style={{ flex: 1 }} onPress={() => setStep(s => s - 1)} />
              )}
              <CandyButton
                tone={isLast ? 'melon' : 'yellow'}
                label={isLast ? '開始使用' : '下一步'}
                style={{ flex: 1 }}
                onPress={() => (isLast ? handleClose() : setStep(s => s + 1))}
              />
            </View>
          </View>
          <PixelStepFrame />
        </View>
      </View>
    </Modal>
  );
};

const ob = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(46, 98, 115, 0.52)', justifyContent: 'center', alignItems: 'center', padding: 22 },
  cardOuter: { width: '100%', maxWidth: 360, position: 'relative' },
  cardInner: { margin: PX, borderRadius: 10, backgroundColor: HEISEI.colors.cream, padding: 22, alignItems: 'center' },
  topRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  stepBadge: { backgroundColor: HEISEI.colors.sky, borderRadius: HEISEI.radius.pill, borderWidth: 1.5, borderColor: HEISEI.colors.border, paddingHorizontal: 11, paddingVertical: 4 },
  stepBadgeTxt: { fontSize: 11, fontWeight: '800', color: HEISEI.colors.text, letterSpacing: 1 },
  skipBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  skipTxt: { fontSize: 12, fontWeight: '700', color: HEISEI.colors.textMuted },
  iconCircle: { width: 82, height: 82, borderRadius: 41, borderWidth: 3, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 16, ...HEISEI.shadow },
  title: { fontSize: 19, fontWeight: '800', color: HEISEI.colors.text, textAlign: 'center', marginBottom: 10 },
  desc: { fontSize: 13, lineHeight: 21, fontWeight: '600', color: HEISEI.colors.textMuted, textAlign: 'center', minHeight: 66 },
  dotsRow: { flexDirection: 'row', gap: 7, marginTop: 14, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D2E4E9' },
  dotActive: { width: 22, backgroundColor: HEISEI.colors.text },
  btnRow: { width: '100%', flexDirection: 'row', gap: 10 }
});