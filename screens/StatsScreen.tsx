import React, { useMemo, useState } from 'react';
import { Image, ImageSourcePropType, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getDaysLeft, getTodayStr, HEISEI, Product, Tone, TONE_BG } from '../theme';
import { AnimalKind, OraclePaperModal, PastelCard } from '../components/HeiseiUI';
import EggBadgeButton from '../components/EggBadgeButton';

type AppProduct = Product & { useCount?: number };

export type BadgeItem = {
  animal: AnimalKind;
  name: string;
  desc: string;
  value: number;
  target: number;
  tone: Tone;
  isUnlocked: boolean;
  progress: number;
};

const BADGE_IMAGES: Record<string, ImageSourcePropType> = {
  初入美妝: require('../assets/badges/cat1.png'),
  底妝研究員: require('../assets/badges/cat2.png'),
  唇彩控: require('../assets/badges/cat3.png'),
  腮紅收藏家: require('../assets/badges/cat4.png'),
  眼妝玩家: require('../assets/badges/cat5.png'),
  心得編輯: require('../assets/badges/cat6.png'),
  整理達人: require('../assets/badges/cat7.png'),
  美妝典藏家: require('../assets/badges/cat8.png'),
};

const CAT_BAR_COLORS = [
  HEISEI.colors.pink,
  HEISEI.colors.melon,
  HEISEI.colors.yellow,
  HEISEI.colors.lilac,
  HEISEI.colors.sky,
  '#F5B994',
  '#B7C9D3',
];

const ProductRowCard = ({ p, onPress }: { p: AppProduct; onPress: (p: AppProduct) => void }) => (
  <Pressable onPress={() => onPress(p)} style={{ marginBottom: 10 }}>
    <PastelCard style={s.card}>
      <View style={s.photoFrame}>
        {p.photo ? (
          <Image source={{ uri: p.photo }} style={s.thumb} />
        ) : (
          <View style={[s.thumb, s.center]}>
            <Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
          </View>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.sub}>{p.brand} / {p.zone}</Text>
        <Text style={s.title}>{p.name}</Text>
        <Text style={s.sub}>{p.category} · 已用 {p.useCount || 0} 次</Text>
      </View>
      <View style={[s.statusPill, getDaysLeft(p.expiry) <= 30 && { backgroundColor: HEISEI.colors.pink }]}>
        <Text style={s.pillTxt}>{p.expiry || '無期限'}</Text>
      </View>
    </PastelCard>
  </Pressable>
);

type Props = {
  subStat: 'badges' | 'charts';
  badges: BadgeItem[];
  products: AppProduct[];
  using: AppProduct[];
  finished: AppProduct[];
  usageLogs: Record<string, string[]>;
  onOpenProductDetail: (id: string) => void;
};

export const StatsScreen: React.FC<Props> = ({
  subStat,
  badges,
  products,
  using,
  finished,
  usageLogs,
  onOpenProductDetail,
}) => {
  const [selectedBadge, setSelectedBadge] = useState<BadgeItem | null>(null);

  const statsData = useMemo(() => {
    const totalUses = products.reduce((sum, p) => sum + (p.useCount || 0), 0);

    const timestamps = products
      .map((p) => (p.createdAt ? new Date(p.createdAt).getTime() : NaN))
      .filter((t) => !Number.isNaN(t));
    const earliestTs = timestamps.length ? Math.min(...timestamps) : Date.now();
    const recordDays = Math.max(1, Math.floor((Date.now() - earliestTs) / 86400000) + 1);
    const estMonthlyUses = Math.round((totalUses / recordDays) * 30);

    const currentMonthPrefix = getTodayStr().slice(0, 7);
    const cutoff30 = new Date();
    cutoff30.setDate(cutoff30.getDate() - 29);
    const cutoff30Str = `${cutoff30.getFullYear()}-${String(cutoff30.getMonth() + 1).padStart(2, '0')}-${String(cutoff30.getDate()).padStart(2, '0')}`;

    let monthUses = 0;
    let last30Uses = 0;
    const usedIdsThisMonth = new Set<string>();

    Object.entries(usageLogs).forEach(([dateKey, ids]) => {
      if (!Array.isArray(ids)) return;
      if (dateKey.startsWith(currentMonthPrefix)) {
        monthUses += ids.length;
        ids.forEach((id) => usedIdsThisMonth.add(id));
      }
      if (dateKey >= cutoff30Str) {
        last30Uses += ids.length;
      }
    });

    const usingIds = new Set(using.map((p) => p.id));
    const activeUsedThisMonth = Array.from(usedIdsThisMonth).filter((id) => usingIds.has(id)).length;
    const monthlyUsageRate = using.length ? Math.round((activeUsedThisMonth / using.length) * 100) : 0;

    const top3 = [...products]
      .filter((p) => (p.useCount || 0) > 0)
      .sort((a, b) => (b.useCount || 0) - (a.useCount || 0))
      .slice(0, 3);

    const coldItems = using.filter((p) => (p.useCount || 0) === 0);

    const catCountMap: Record<string, number> = {};
    products.forEach((p) => {
      catCountMap[p.category] = (catCountMap[p.category] || 0) + 1;
    });
    const categoryStats = Object.entries(catCountMap)
      .map(([name, count], idx) => ({
        name,
        count,
        pct: products.length ? Math.round((count / products.length) * 100) : 0,
        color: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count)
      .map((item, idx) => ({ ...item, color: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length] }));

    const emptyRate = products.length ? Math.round((finished.length / products.length) * 100) : 0;

    return {
      totalUses,
      recordDays,
      estMonthlyUses,
      monthUses,
      last30Uses,
      monthlyUsageRate,
      activeUsedThisMonth,
      top3,
      coldItems,
      categoryStats,
      emptyRate,
    };
  }, [products, using, finished, usageLogs]);

  return (
    <>
      {subStat === 'badges' ? (
        <View style={s.grid}>
          {badges.map((b) => {
            const catImg = BADGE_IMAGES[b.name];
            return (
              <Pressable
                key={b.name}
                onPress={() => setSelectedBadge(b)}
                style={({ pressed }) => [
                  s.badgeSlot,
                  pressed && { transform: [{ scale: 0.94 }] },
                ]}
              >
                {b.isUnlocked && catImg ? (
                  <Image source={catImg} style={s.catBadgeImg} resizeMode="contain" />
                ) : (
                  <EggBadgeButton
                    size={80}
                    isOpen={false}
                    dim
                    accentColor={TONE_BG[b.tone] || '#FFFDF8'}
                  />
                )}
                <Text
                  style={[s.pillTxt, { marginTop: 6, opacity: b.isUnlocked ? 1 : 0.5 }]}
                  numberOfLines={1}
                >
                  {b.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <>
          {/* 1. 焦點大卡 (Hero Card) + 三欄無框摘要 */}
          <PastelCard tone="melon" style={s.heroCard}>
            <View style={s.row}>
              <Text style={s.heroLabel}>✦ 本月使用品率</Text>
              <View style={s.heroPill}>
                <Text style={s.pillTxt}>近30天 {statsData.last30Uses} 次</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
              <Text style={s.heroNum}>{statsData.monthlyUsageRate}</Text>
              <Text style={s.heroUnit}>%</Text>
              <Text style={[s.sub, { marginLeft: 6 }]}>
                ({statsData.activeUsedThisMonth} / {using.length} 件使用中)
              </Text>
            </View>
            <View style={[s.barTrack, { backgroundColor: 'rgba(255,255,255,0.65)', height: 8, marginTop: 12 }]}>
              <View style={[s.barFill, { width: `${statsData.monthlyUsageRate}%`, borderRadius: 4 }]} />
            </View>

            <View style={s.heroDivider} />
            <View style={s.heroMetaRow}>
              <View style={s.heroMetaItem}>
                <Text style={s.heroMetaVal}>{statsData.monthUses}</Text>
                <Text style={s.heroMetaLbl}>本月拿取</Text>
              </View>
              <View style={s.heroMetaSep} />
              <View style={s.heroMetaItem}>
                <Text style={s.heroMetaVal}>~{statsData.estMonthlyUses}</Text>
                <Text style={s.heroMetaLbl}>預估月頻率</Text>
              </View>
              <View style={s.heroMetaSep} />
              <View style={s.heroMetaItem}>
                <Text style={s.heroMetaVal}>{statsData.emptyRate}%</Text>
                <Text style={s.heroMetaLbl}>空瓶率</Text>
              </View>
            </View>
          </PastelCard>

          {/* 2. 最常使用 Top 3 */}
          <View style={[s.secRow, { marginTop: 18 }]}>
            <Text style={s.secTitle}>✦ 愛用品排行 Top 3</Text>
            <Text style={s.sub}>累計 {statsData.totalUses} 次</Text>
          </View>
          {statsData.top3.length ? (
            <PastelCard style={{ padding: 14, marginBottom: 18 }}>
              {statsData.top3.map((p, idx) => {
                const maxUse = statsData.top3[0]?.useCount || 1;
                const ratio = Math.max(12, Math.round(((p.useCount || 0) / maxUse) * 100));
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => onOpenProductDetail(p.id)}
                    style={[
                      s.rankRow,
                      idx === statsData.top3.length - 1 && { borderBottomWidth: 0, paddingBottom: 4 },
                    ]}
                  >
                    <View
                      style={[
                        s.rankBadge,
                        idx === 0 && { backgroundColor: HEISEI.colors.yellow },
                        idx === 1 && { backgroundColor: '#EFE8DC' },
                        idx === 2 && { backgroundColor: '#F5EFE6' },
                      ]}
                    >
                      <Text style={s.rankNum}>{idx + 1}</Text>
                    </View>
                    <View style={s.rankThumb}>
                      {p.photo ? (
                        <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                      ) : (
                        <Text style={s.sub}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={s.row}>
                        <Text style={[s.title, { flex: 1, marginRight: 8 }]} numberOfLines={1}>
                          {p.brand} {p.name}
                        </Text>
                        <Text style={s.rankUseTxt}>{p.useCount || 0} 次</Text>
                      </View>
                      <View style={[s.barTrack, { height: 5, marginTop: 6 }]}>
                        <View
                          style={[
                            s.barFill,
                            { width: `${ratio}%`, backgroundColor: idx === 0 ? '#E8B84B' : HEISEI.colors.ink },
                          ]}
                        />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </PastelCard>
          ) : (
            <PastelCard style={[s.box, { marginBottom: 18 }]}>
              <Text style={[s.muted, { textAlign: 'center', paddingVertical: 8 }]}>
                尚未有拿取紀錄，智慧收納盒感應使用後將自動排行
              </Text>
            </PastelCard>
          )}

          {/* 3. 品類組成（堆疊彩條） */}
          <View style={s.secRow}>
            <Text style={s.secTitle}>✦ 化妝櫃品類組成</Text>
            <Text style={s.sub}>共 {products.length} 件</Text>
          </View>
          <PastelCard style={{ padding: 16, marginBottom: 18 }}>
            {statsData.categoryStats.length ? (
              <>
                <View style={s.stackedBar}>
                  {statsData.categoryStats.map((item, idx) => (
                    <View
                      key={item.name}
                      style={{
                        flex: item.count,
                        backgroundColor: item.color,
                        marginRight: idx === statsData.categoryStats.length - 1 ? 0 : 2,
                      }}
                    />
                  ))}
                </View>
                <View style={s.legendGrid}>
                  {statsData.categoryStats.map((item) => (
                    <View key={item.name} style={s.legendItem}>
                      <View style={[s.legendDot, { backgroundColor: item.color }]} />
                      <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>{item.name}</Text>
                      <Text style={s.sub}>{item.count} ({item.pct}%)</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text style={[s.muted, { textAlign: 'center', paddingVertical: 8 }]}>
                新增商品後即可查看各品類佔比
              </Text>
            )}
          </PastelCard>

          {/* 4. 冷宮警示（橫向滑動卡片） */}
          <View style={s.secRow}>
            <Text style={s.secTitle}>✦ 冷宮警示</Text>
            <Text style={[s.sub, statsData.coldItems.length > 0 && { color: HEISEI.colors.danger }]}>
              {statsData.coldItems.length} 件尚未使用
            </Text>
          </View>
          {statsData.coldItems.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              {statsData.coldItems.map((p) => (
                <Pressable key={p.id} onPress={() => onOpenProductDetail(p.id)} style={s.coldCard}>
                  <View style={s.coldImgBox}>
                    {p.photo ? (
                      <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                    ) : (
                      <Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                    )}
                    <View style={s.coldTag}>
                      <Text style={s.coldTagTxt}>0 次</Text>
                    </View>
                  </View>
                  <Text style={s.sub} numberOfLines={1}>{p.brand}</Text>
                  <Text style={[s.title, { marginTop: 2 }]} numberOfLines={1}>{p.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <PastelCard style={[s.box, { marginBottom: 20 }]}>
              <Text style={[s.muted, { textAlign: 'center', paddingVertical: 6 }]}>
                太棒了！所有使用中的單品都有被好好寵幸
              </Text>
            </PastelCard>
          )}

          {/* 5. 已空瓶使用紀錄 */}
          <Text style={[s.secTitle, { marginBottom: 10 }]}>✦ 已空瓶使用紀錄</Text>
          {finished.length ? (
            finished.map((p) => <ProductRowCard key={p.id} p={p} onPress={(x) => onOpenProductDetail(x.id)} />)
          ) : (
            <PastelCard style={s.box}>
              <Text style={s.muted}>尚未有空瓶紀錄，可在商品詳細資料中標記空瓶</Text>
            </PastelCard>
          )}
        </>
      )}

      {/* 成就徽章籤詩彈窗 */}
      {selectedBadge && (
        <OraclePaperModal
          visible={!!selectedBadge}
          onClose={() => setSelectedBadge(null)}
          sub="NOVERDUE BADGE ORACLE"
          title={selectedBadge.isUnlocked ? '已解鎖' : '挑戰中'}
          tag={
            selectedBadge.isUnlocked
              ? 'UNLOCKED 達成成就'
              : `進度 ${Math.min(selectedBadge.value, selectedBadge.target)} / ${selectedBadge.target}`
          }
          tagTone={selectedBadge.isUnlocked ? 'green' : 'blue'}
        >
          <View style={{ alignItems: 'center', marginVertical: 10 }}>
            {selectedBadge.isUnlocked && BADGE_IMAGES[selectedBadge.name] ? (
              <Image
                source={BADGE_IMAGES[selectedBadge.name]}
                style={s.catBadgeImgLarge}
                resizeMode="contain"
              />
            ) : (
              <EggBadgeButton
                size={140}
                isOpen={false}
                dim
                accentColor={TONE_BG[selectedBadge.tone] || '#FFFDF8'}
              />
            )}
          </View>
          <View style={s.poemBox}>
            <Text style={s.poemTitle}>{selectedBadge.name}</Text>
            <Text style={s.poemTxt}>達成條件：{selectedBadge.desc}</Text>
            <View style={[s.barTrack, { marginTop: 10 }]}>
              <View
                style={[
                  s.barFill,
                  {
                    width: `${selectedBadge.progress}%`,
                    backgroundColor: selectedBadge.isUnlocked ? '#9ED670' : '#CBE0E6',
                  },
                ]}
              />
            </View>
          </View>
          <Pressable onPress={() => setSelectedBadge(null)} style={s.paperCloseBtn}>
            <Text style={s.paperCloseTxt}>{selectedBadge.isUnlocked ? '收下這份成就' : '繼續努力'}</Text>
          </Pressable>
        </OraclePaperModal>
      )}
    </>
  );
};

const s = StyleSheet.create({
  title: { fontSize: 15, color: HEISEI.colors.text, fontWeight: '600' },
  txt: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '500' },
  sub: { fontSize: 13, color: HEISEI.colors.textMuted, fontWeight: '400' },
  muted: { fontSize: 14, color: HEISEI.colors.textMuted, fontWeight: '400' },
  pillTxt: { fontSize: 12, color: HEISEI.colors.text, fontWeight: '500' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  secTitle: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text, letterSpacing: 0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 16 },
  badgeSlot: { width: '31.5%', minHeight: 96, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  catBadgeImg: { width: 92, height: 92 },
  catBadgeImgLarge: { width: 140, height: 140 },
  box: { padding: 18, marginBottom: 14 },
  barTrack: { height: 6, backgroundColor: '#EDE5D8', borderRadius: 3, overflow: 'hidden', marginTop: 10 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.ink, borderRadius: 3 },
  heroCard: { padding: 20, marginBottom: 4 },
  heroLabel: { fontSize: 14, fontWeight: '600', color: HEISEI.colors.text },
  heroPill: { backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  heroNum: { fontSize: 44, fontWeight: '700', color: HEISEI.colors.text, lineHeight: 50 },
  heroUnit: { fontSize: 20, fontWeight: '600', color: HEISEI.colors.text },
  heroDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginVertical: 14 },
  heroMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  heroMetaItem: { alignItems: 'center', flex: 1 },
  heroMetaVal: { fontSize: 18, fontWeight: '700', color: HEISEI.colors.text },
  heroMetaLbl: { fontSize: 12, color: HEISEI.colors.textMuted, marginTop: 2 },
  heroMetaSep: { width: 1, height: 24, backgroundColor: 'rgba(0,0,0,0.08)' },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#F1EAE0' },
  rankBadge: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rankNum: { fontSize: 13, fontWeight: '700', color: HEISEI.colors.text },
  rankThumb: { width: 42, height: 42, borderRadius: 10, backgroundColor: '#F3ECE0', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  rankUseTxt: { fontSize: 13, fontWeight: '700', color: HEISEI.colors.text },
  stackedBar: { flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden', backgroundColor: '#F3ECE0', marginBottom: 14 },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  legendItem: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  coldCard: { width: 118, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 8, marginRight: 10, ...HEISEI.shadow },
  coldImgBox: { width: '100%', height: 96, borderRadius: 10, backgroundColor: '#F3ECE0', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  coldTag: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(45,45,45,0.75)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  coldTagTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  photoFrame: { width: 60, height: 60, borderRadius: 12, backgroundColor: '#F3ECE0', overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  center: { backgroundColor: '#EFE8DC', alignItems: 'center', justifyContent: 'center' },
  statusPill: { borderRadius: 10, backgroundColor: '#F3ECE0', paddingHorizontal: 10, paddingVertical: 4 },
  poemBox: { backgroundColor: '#F5EFE6', paddingVertical: 16, paddingHorizontal: 16, borderRadius: 14, marginTop: 10, marginBottom: 18 },
  poemTitle: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text, textAlign: 'center', marginBottom: 6 },
  poemTxt: { fontSize: 14, textAlign: 'center', lineHeight: 22, color: HEISEI.colors.textMuted, fontWeight: '400' },
  paperCloseBtn: { width: '100%', paddingVertical: 14, borderRadius: 14, backgroundColor: HEISEI.colors.ink, alignItems: 'center' },
  paperCloseTxt: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
});