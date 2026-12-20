import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HEISEI, Product, Tab, Tone } from '../theme';
import { PastelCard, TamagotchiWidget } from '../components/HeiseiUI';
import { DailyOmikuji } from '../components/DailyOmikuji';

type AppProduct = Product & { useCount?: number };

type Props = {
  lv: number;
  lvTitle: string;
  exp: number;
  checked: boolean;
  pendingCount: number;
  showExpiryDot?: boolean;
  using: AppProduct[];
  finishedCount: number;
  avg: string;
  streak: number;
  onPet: () => void;
  onCheckIn: () => void;
  onNavigateTab: (tab: Tab, subProd?: 'all' | 'using' | 'finished') => void;
  onOpenExpiry: () => void;
  onOpenProductDetail: (id: string) => void;
  onGoAdd: () => void;
};

export const DashboardScreen: React.FC<Props> = ({
  lv,
  lvTitle,
  exp,
  checked,
  pendingCount,
  showExpiryDot = false,
  using,
  finishedCount,
  avg,
  streak,
  onPet,
  onCheckIn,
  onNavigateTab,
  onOpenExpiry,
  onOpenProductDetail,
  onGoAdd,
}) => {
  const cards: [string, string | number, Tone, () => void][] = [
    ['使用中', using.length, 'melon', () => onNavigateTab('products', 'using')],
    ['30天到期', pendingCount, 'pink', onOpenExpiry],
    ['已空瓶', finishedCount, 'yellow', () => onNavigateTab('products', 'finished')],
    ['平均評分', avg, 'lilac', () => onNavigateTab('records')],
  ];

  return (
    <>
      <TamagotchiWidget
        lv={lv}
        title={lvTitle}
        exp={exp}
        checked={checked}
        expiryCount={pendingCount}
        streak={streak}
        onPet={onPet}
        onCheckIn={onCheckIn}
      />

      <View style={s.grid}>
        {cards.map(([k, v, t, onTap]) => {
          const isExpiryAlert = k === '30天到期' && Number(v) > 0;
          const showDot = isExpiryAlert && showExpiryDot;
          return (
            <Pressable
              key={k}
              onPress={onTap}
              style={({ pressed }) => [
                { width: '48.2%' },
                pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 },
              ]}
            >
              <PastelCard tone={t} style={[s.statBox, { width: '100%' }]}>
                <View style={s.row}>
                  <Text style={s.sub}>{k}</Text>
                  {showDot && <View style={s.alertDot} />}
                </View>
                <Text style={[s.num, showDot && { color: HEISEI.colors.danger }]}>{v}</Text>
              </PastelCard>
            </Pressable>
          );
        })}
      </View>

      <DailyOmikuji
        cosmetics={using}
        onOpenProduct={(p) => onOpenProductDetail(p.id)}
        onGoAdd={onGoAdd}
      />
    </>
  );
};

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 16 },
  statBox: { width: '100%', padding: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sub: { fontSize: 13, color: HEISEI.colors.textMuted, fontWeight: '400' },
  num: { fontSize: 28, color: HEISEI.colors.text, fontWeight: '600', marginTop: 6 },
  alertDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: HEISEI.colors.danger },
});