import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import {
  COMMUNITY_API_URL,
  CommunityPost,
  HEISEI,
  PERSONA_OPTIONS,
  Product,
  REVIEW_TAGS,
} from '../theme';
import { CandyButton, PastelCard, SearchPill, SheetModal } from '../components/HeiseiUI';

type AppProduct = Product & { useCount?: number };

const blankReview = (productId = '') => ({
  productId,
  anonName: '',
  persona: '混肌代表',
  rating: 5,
  tags: [] as string[],
  text: '',
});

const formatPostTime = (iso: string) => {
  const d = new Date(iso);
  return !iso || Number.isNaN(d.getTime())
    ? '剛剛'
    : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

type Props = {
  subRec: 'mine' | 'community';
  products: AppProduct[];
  categories: string[];
  avg: string;
  posts: CommunityPost[];
  setPosts: React.Dispatch<React.SetStateAction<CommunityPost[]>>;
  likedPostIds: string[];
  setLikedPostIds: React.Dispatch<React.SetStateAction<string[]>>;
  myPostIds: string[];
  setMyPostIds: React.Dispatch<React.SetStateAction<string[]>>;
  commLoading: boolean;
  onFetchPosts: () => void;
  onOpenProductDetail: (id: string) => void;
  onOpenReviewModal: (product: AppProduct) => void;
  onGoAddProduct: () => void;
  showToast: (msg: string) => void;
};

export const RecordsScreen: React.FC<Props> = ({
  subRec,
  products,
  categories,
  avg,
  posts,
  setPosts,
  likedPostIds,
  setLikedPostIds,
  myPostIds,
  setMyPostIds,
  commLoading,
  onFetchPosts,
  onOpenProductDetail,
  onOpenReviewModal,
  onGoAddProduct,
  showToast,
}) => {
  const [myReviewSearch, setMyReviewSearch] = useState('');
  const [commSearch, setCommSearch] = useState('');
  const [commCat, setCommCat] = useState('全部');
  const [commSubmitting, setCommSubmitting] = useState(false);
  const [showCommModal, setShowCommModal] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [commForm, setCommForm] = useState(blankReview());

  const postSheet = (body: object) =>
    fetch(COMMUNITY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    });

  // 我的評價分頁資料
  const myReviewQuery = myReviewSearch.trim().toLowerCase();
  const reviewedItems = useMemo(
    () =>
      products.filter(
        (p) =>
          ((typeof p.rating === 'number' && p.rating > 0) || !!String(p.review || '').trim()) &&
          (!myReviewQuery || `${p.brand} ${p.name} ${p.review || ''}`.toLowerCase().includes(myReviewQuery))
      ),
    [products, myReviewQuery]
  );

  const unreviewedFinished = useMemo(
    () =>
      products.filter(
        (p) =>
          p.status === 'finished' &&
          !p.rating &&
          !String(p.review || '').trim() &&
          (!myReviewQuery || `${p.brand} ${p.name}`.toLowerCase().includes(myReviewQuery))
      ),
    [products, myReviewQuery]
  );

  const visiblePosts = posts.filter((p) => {
    const q = commSearch.trim().toLowerCase();
    return (
      (commCat === '全部' || p.category === commCat) &&
      (!q ||
        `${p.brand} ${p.name} ${p.category} ${p.anonName} ${p.persona} ${p.tags.join(' ')} ${p.text}`
          .toLowerCase()
          .includes(q))
    );
  });

  // 從現有社群貼文自動統計「熱門搜尋」（最多顯示前 6 個）
  const trendingKeywords = useMemo(() => {
    const counts: Record<string, number> = {};
    const addCount = (word?: string) => {
      const w = String(word || '').trim();
      if (!w) return;
      counts[w] = (counts[w] || 0) + 1;
    };

    posts.forEach((p) => {
      addCount(p.brand);
      p.tags?.forEach((t) => addCount(t));
    });

    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([word]) => word);

    // 如果雲端還沒有貼文，先顯示預設熱門詞
    return sorted.length > 0
      ? sorted
      : ['口紅', '持妝', '不卡粉', '防曬', '保濕', '霧面'];
  }, [posts]);

  const openCommunityForm = () => {
    if (!products.length) {
      return Alert.alert('化妝櫃還是空的喔', '請先新增至少一件商品，才能選擇商品發表實測評論！', [
        { text: '取消', style: 'cancel' },
        { text: '前往新增', onPress: onGoAddProduct },
      ]);
    }
    setEditingPost(null);
    setCommForm(blankReview(products[0].id));
    setShowCommModal(true);
  };

  const openEditCommunityPost = (post: CommunityPost) => {
    setEditingPost(post);
    setCommForm({
      productId: '',
      anonName: post.anonName === '匿名美妝控' ? '' : post.anonName || '',
      persona: post.persona || '混肌代表',
      rating: post.rating || 5,
      tags: Array.isArray(post.tags) ? post.tags : [],
      text: post.text || '',
    });
    setShowCommModal(true);
  };

  const handlePublishReview = async () => {
    if (!commForm.text.trim()) return Alert.alert('請填寫總評論心得');

    if (editingPost) {
      setCommSubmitting(true);
      const updatedFields = {
        anonName: commForm.anonName.trim() || '匿名美妝控',
        persona: commForm.persona,
        rating: commForm.rating,
        tags: commForm.tags,
        text: commForm.text.trim(),
      };
      try {
        const json = await (
          await postSheet({ action: 'edit', id: editingPost.id, ...updatedFields })
        ).json();
        if (json.success) {
          setPosts((prev) =>
            prev.map((p) => (p.id === editingPost.id ? { ...p, ...updatedFields } : p))
          );
          setEditingPost(null);
          setShowCommModal(false);
          showToast('已更新實測評論');
        } else {
          Alert.alert('更新失敗', '請確認 Google Apps Script 已支援 edit 功能');
        }
      } catch {
        Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
      } finally {
        setCommSubmitting(false);
      }
      return;
    }

    const targetProd = products.find((p) => p.id === commForm.productId);
    if (!targetProd) return Alert.alert('請選擇要評論的商品');

    setCommSubmitting(true);
    const payload = {
      id: Date.now().toString(),
      anonName: commForm.anonName.trim() || '匿名美妝控',
      persona: commForm.persona,
      brand: targetProd.brand,
      name: targetProd.name,
      category: targetProd.category,
      rating: commForm.rating,
      tags: commForm.tags,
      text: commForm.text.trim(),
    };

    try {
      const json = await (await postSheet(payload)).json();
      if (json.success) {
        setPosts((prev) => [{ ...payload, timestamp: new Date().toISOString(), likes: 0 }, ...prev]);
        setMyPostIds((prev) => (prev.includes(payload.id) ? prev : [...prev, payload.id]));
        setShowCommModal(false);
        showToast('已發佈至雲端社群牆');
      } else {
        Alert.alert('發佈失敗', 'Google 試算表寫入異常，請稍後再試');
      }
    } catch {
      Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
    } finally {
      setCommSubmitting(false);
    }
  };

  const handleDeleteCommunityPost = (post: CommunityPost) => {
    Alert.alert('刪除評論', `確定要刪除「${post.brand} ${post.name}」的這篇實測評論嗎？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: async () => {
          try {
            const json = await (await postSheet({ action: 'delete', id: post.id })).json();
            if (json.success) {
              setPosts((prev) => prev.filter((p) => p.id !== post.id));
              setMyPostIds((prev) => prev.filter((id) => id !== post.id));
              showToast('已刪除評論');
            } else {
              Alert.alert('刪除失敗', '請確認 Google Apps Script 已支援 delete 功能');
            }
          } catch {
            Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
          }
        },
      },
    ]);
  };

  const handleLikePost = (post: CommunityPost) => {
    const liked = likedPostIds.includes(post.id);
    const delta = liked ? -1 : 1;
    setLikedPostIds((prev) =>
      liked ? prev.filter((id) => id !== post.id) : [...prev, post.id]
    );
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, likes: Math.max(0, p.likes + delta) } : p))
    );
    postSheet({ action: 'like', id: post.id, delta }).catch(() => {});
  };

  return (
    <>
      {subRec === 'mine' ? (
        <>
          <SearchPill
            value={myReviewSearch}
            onChangeText={setMyReviewSearch}
            placeholder="搜尋商品名稱、品牌或心得..."
          />

          <View style={s.myReviewSummary}>
            <Text style={s.sub}>
              已寫 <Text style={s.myReviewSummaryBold}>{reviewedItems.length}</Text> 篇心得
              {' · '}
              平均 <Text style={s.myReviewSummaryBold}>{avg}</Text> 星
            </Text>
          </View>

          {reviewedItems.length ? (
            reviewedItems.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => onOpenReviewModal(p)}
                style={({ pressed }) => [{ marginBottom: 12 }, pressed && { opacity: 0.92 }]}
              >
                <PastelCard style={s.myReviewCard}>
                  <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation?.();
                        onOpenProductDetail(p.id);
                      }}
                      style={s.myReviewLargeThumb}
                    >
                      {p.photo ? (
                        <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                      ) : (
                        <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.textMuted }}>
                          {p.brand.slice(0, 2).toUpperCase() || 'HR'}
                        </Text>
                      )}
                    </Pressable>

                    <View style={{ flex: 1 }}>
                      <View style={s.row}>
                        <View style={{ flexDirection: 'row', gap: 2 }}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Ionicons
                              key={n}
                              name={n <= (p.rating || 0) ? 'star' : 'star-outline'}
                              size={17}
                              color={n <= (p.rating || 0) ? '#F4C64E' : '#D6C9B8'}
                            />
                          ))}
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          {p.status === 'finished' && (
                            <View style={[s.statusPill, { backgroundColor: HEISEI.colors.yellow, paddingHorizontal: 8, paddingVertical: 2 }]}>
                              <Text style={s.pillTxt}>已空瓶</Text>
                            </View>
                          )}
                          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                            <Path
                              d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
                              stroke={HEISEI.colors.textMuted}
                              strokeWidth={1.8}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </Svg>
                        </View>
                      </View>

                      <Text
                        style={[
                          s.myReviewBody,
                          !String(p.review || '').trim() && { color: HEISEI.colors.textMuted, fontStyle: 'italic' },
                        ]}
                      >
                        {String(p.review || '').trim() || '已評分，點擊補上文字心得...'}
                      </Text>

                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          onOpenProductDetail(p.id);
                        }}
                        style={s.myReviewProdChip}
                      >
                        <Text style={[s.sub, { flex: 1, color: HEISEI.colors.text }]} numberOfLines={1}>
                          {p.brand} · {p.name}
                        </Text>
                        <Ionicons name="chevron-forward" size={14} color={HEISEI.colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>
                </PastelCard>
              </Pressable>
            ))
          ) : (
            <PastelCard style={s.box}>
              <Text style={[s.muted, { textAlign: 'center', paddingVertical: 12 }]}>
                {myReviewQuery
                  ? '找不到符合搜尋條件的心得喔'
                  : '還沒有寫下任何心得喔\n點擊化妝櫃裡任一商品的「心得」按鈕開始記錄吧'}
              </Text>
            </PastelCard>
          )}

          {unreviewedFinished.length > 0 && (
            <View style={{ marginTop: 10 }}>
              <Text style={[s.secTitle, { marginBottom: 10 }]}>✦ 待補心得的空瓶</Text>
              {unreviewedFinished.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => onOpenReviewModal(p)}
                  style={s.emptyDraftCard}
                >
                  <Ionicons name="sparkles-outline" size={16} color={HEISEI.colors.textMuted} />
                  <Text style={[s.sub, { flex: 1 }]} numberOfLines={1}>
                    你空瓶了「{p.brand} {p.name}」，點擊記錄使用感受
                  </Text>
                  <Ionicons name="add-circle-outline" size={18} color={HEISEI.colors.ink} />
                </Pressable>
              ))}
            </View>
          )}
        </>
      ) : (
        <>
          <SearchPill
            value={commSearch}
            onChangeText={setCommSearch}
            placeholder="搜尋品牌、品名、標籤或心得..."
          />

          {/* 熱門搜尋列（沒輸入關鍵字時顯示） */}
          {!commSearch.trim() && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 }}>
              <Text style={[s.sub, { fontWeight: '600', color: HEISEI.colors.ink }]}>熱門</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {trendingKeywords.map((kw) => (
                  <Pressable
                    key={kw}
                    onPress={() => setCommSearch(kw)}
                    style={{
                      backgroundColor: '#F3ECE0',
                      borderRadius: 10,
                      paddingVertical: 5,
                      paddingHorizontal: 11,
                      marginRight: 7,
                    }}
                  >
                    <Text style={[s.pillTxt, { color: HEISEI.colors.text }]}>{kw}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {['全部', ...categories].map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCommCat(cat)}
                style={[s.chipPill, commCat === cat && s.chipPillActive, { marginRight: 7 }]}
              >
                <Text style={[s.chipTxt, commCat === cat && s.chipTxtActive]}>{cat}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={[s.row, { marginBottom: 10 }]}>
            <Text style={s.secTitle}>✦ 匿名實測 ({visiblePosts.length})</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <CandyButton small tone="cream" label={commLoading ? '讀取中...' : '重新整理'} onPress={onFetchPosts} />
              <CandyButton small tone="melon" label="+ 發表實測" onPress={openCommunityForm} />
            </View>
          </View>

          {commLoading && !posts.length ? (
            <PastelCard style={[s.box, { alignItems: 'center', paddingVertical: 28 }]}>
              <ActivityIndicator color={HEISEI.colors.text} />
              <Text style={[s.sub, { marginTop: 8 }]}>正在從雲端讀取最新實測評論...</Text>
            </PastelCard>
          ) : visiblePosts.length ? (
            visiblePosts.map((c) => {
              const isLiked = likedPostIds.includes(c.id);
              const isMine = myPostIds.includes(c.id);
              return (
                <PastelCard key={c.id} tone="cream" style={s.postCard}>
                  <View style={s.authorRow}>
                    <View style={s.avatarCircle}>
                      <Text style={s.title}>{(c.anonName || '匿').slice(0, 1)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={s.title}>{c.anonName || '匿名美妝控'}</Text>
                        <View style={s.personaBadge}>
                          <Text style={s.pillTxt}>{c.persona || '混肌代表'}</Text>
                        </View>
                      </View>
                      <Text style={s.sub}>{formatPostTime(c.timestamp)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ flexDirection: 'row', gap: 2 }}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Ionicons
                            key={n}
                            name={n <= c.rating ? 'star' : 'star-outline'}
                            size={14}
                            color={n <= c.rating ? '#F4C64E' : '#D6C9B8'}
                          />
                        ))}
                      </View>
                      {isMine && (
                        <Pressable
                          onPress={() =>
                            Alert.alert('管理這篇評論', '請選擇要執行的操作', [
                              { text: '編輯評論', onPress: () => openEditCommunityPost(c) },
                              { text: '刪除評論', style: 'destructive', onPress: () => handleDeleteCommunityPost(c) },
                              { text: '取消', style: 'cancel' },
                            ])
                          }
                          hitSlop={8}
                          style={{ paddingLeft: 2, paddingVertical: 2 }}
                        >
                          <Ionicons name="ellipsis-horizontal" size={18} color={HEISEI.colors.textMuted} />
                        </Pressable>
                      )}
                    </View>
                  </View>
                  <View style={s.prodTagBox}>
                    <View style={s.catMiniBadge}>
                      <Text style={s.pillTxt}>{c.category}</Text>
                    </View>
                    <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>
                      {c.brand} · {c.name}
                    </Text>
                  </View>
                  {!!c.tags?.length && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {c.tags.map((t) => (
                        <View key={t} style={s.reviewTagPill}>
                          <Text style={s.pillTxt}>#{t}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  <Text style={s.bodyTxt}>{c.text}</Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
                    <Pressable
                      onPress={() => handleLikePost(c)}
                      style={[s.likeBtn, isLiked && { backgroundColor: 'rgba(246, 180, 200, 0.65)' }]}
                    >
                      <Ionicons
                        name={isLiked ? 'heart' : 'heart-outline'}
                        size={13}
                        color={isLiked ? HEISEI.colors.danger : HEISEI.colors.text}
                      />
                      <Text style={s.pillTxt}>有幫助 {c.likes}</Text>
                    </Pressable>
                  </View>
                </PastelCard>
              );
            })
          ) : (
            <PastelCard style={s.box}>
              <Text style={[s.muted, { textAlign: 'center', paddingVertical: 16 }]}>
                目前還沒有符合條件的實測評論{'\n'}點擊右上角「+ 發表實測」搶先分享第一篇心得！
              </Text>
            </PastelCard>
          )}
        </>
      )}

      {/* 發表 / 編輯匿名實測評論彈窗 */}
      <SheetModal
        visible={showCommModal}
        onClose={() => {
          setEditingPost(null);
          setShowCommModal(false);
        }}
        title={editingPost ? '✦ 編輯匿名實測評論' : '✦ 發表匿名實測評論'}
        maxHeight="88%"
      >
        <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
          <Text style={s.secLabel}>1. {editingPost ? '評論的單品（固定不可更改）' : '選擇要評論的化妝櫃單品'}</Text>
          {editingPost ? (
            <View style={[s.prodTagBox, { marginTop: 0, marginBottom: 6 }]}>
              <View style={s.catMiniBadge}>
                <Text style={s.pillTxt}>{editingPost.category}</Text>
              </View>
              <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>
                {editingPost.brand} · {editingPost.name}
              </Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
              {products.map((p) => {
                const isSel = commForm.productId === p.id;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setCommForm((f) => ({ ...f, productId: p.id }))}
                    style={[
                      s.selectProdChip,
                      isSel && { backgroundColor: HEISEI.colors.ink, borderColor: HEISEI.colors.ink },
                    ]}
                  >
                    <Text style={[s.sub, isSel && { color: HEISEI.colors.cream }]}>{p.category}</Text>
                    <Text style={[s.title, isSel && { color: HEISEI.colors.cream }]} numberOfLines={1}>
                      {p.brand} {p.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          <Text style={s.secLabel}>2. 設定匿名身分（Dcard 風格）</Text>
          <TextInput
            value={commForm.anonName}
            onChangeText={(v) => setCommForm((f) => ({ ...f, anonName: v }))}
            placeholder="自訂匿名暱稱（留空則顯示「匿名美妝控」）"
            placeholderTextColor={HEISEI.colors.textMuted}
            style={[s.input, { marginBottom: 8 }]}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {PERSONA_OPTIONS.map((p) => (
              <Pressable
                key={p}
                onPress={() => setCommForm((f) => ({ ...f, persona: p }))}
                style={[s.chip, commForm.persona === p && { backgroundColor: HEISEI.colors.pink }]}
              >
                <Text style={s.pillTxt}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.secLabel}>3. 整體推薦星級（{commForm.rating} / 5 星）</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} onPress={() => setCommForm((f) => ({ ...f, rating: n }))} style={s.starBtn}>
                <Ionicons
                  name={n <= commForm.rating ? 'star' : 'star-outline'}
                  size={28}
                  color={n <= commForm.rating ? '#F4C64E' : '#D6C9B8'}
                />
              </Pressable>
            ))}
          </View>
          <Text style={s.secLabel}>4. 選擇實測感受標籤（可多選）</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {REVIEW_TAGS.map((tag) => {
              const active = commForm.tags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() =>
                    setCommForm((f) => ({
                      ...f,
                      tags: active ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
                    }))
                  }
                  style={[s.chip, active && { backgroundColor: HEISEI.colors.sky }]}
                >
                  <Text style={s.pillTxt}>#{tag}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={s.secLabel}>5. 撰寫總評論心得</Text>
          <TextInput
            value={commForm.text}
            onChangeText={(v) => setCommForm((f) => ({ ...f, text: v }))}
            placeholder="分享質地、持妝度、顯色度或是否會回購..."
            placeholderTextColor={HEISEI.colors.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[s.input, { minHeight: 92 }]}
          />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 10 }}>
            <Pressable
              onPress={() => {
                setEditingPost(null);
                setShowCommModal(false);
              }}
              style={s.btnCancel}
            >
              <Text style={s.title}>取消</Text>
            </Pressable>
            <Pressable
              onPress={handlePublishReview}
              disabled={commSubmitting}
              style={[s.btnConfirm, commSubmitting && { opacity: 0.6 }]}
            >
              <Text style={[s.title, { color: HEISEI.colors.cream }]}>
                {commSubmitting
                  ? editingPost
                    ? '儲存中...'
                    : '發佈中...'
                  : editingPost
                    ? '儲存修改'
                    : '送出匿名評論'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SheetModal>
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
  secTitle: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text, letterSpacing: 0.3 },
  secLabel: { fontSize: 14, fontWeight: '600', color: HEISEI.colors.text, marginTop: 14, marginBottom: 8 },
  box: { padding: 18, marginBottom: 14 },
  statusPill: { borderRadius: 10, backgroundColor: '#F3ECE0', paddingHorizontal: 10, paddingVertical: 4 },
  myReviewSummary: { backgroundColor: '#FAF5EE', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 12, alignItems: 'center' },
  myReviewSummaryBold: { fontWeight: '700', color: HEISEI.colors.text },
  myReviewCard: { padding: 14 },
  myReviewLargeThumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#EFE8DC', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  myReviewBody: { fontSize: 15, lineHeight: 22, color: HEISEI.colors.text, marginTop: 8, marginBottom: 10 },
  myReviewProdChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F8F3EB', borderRadius: 9, paddingVertical: 6, paddingHorizontal: 10 },
  emptyDraftCard: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D6C9B8', backgroundColor: '#FAF5EE', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 },
  chipPill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#FFFFFF', ...HEISEI.shadow },
  chipPillActive: { backgroundColor: HEISEI.colors.ink },
  chipTxt: { fontSize: 14, fontWeight: '500', color: HEISEI.colors.text },
  chipTxtActive: { color: '#FFFFFF' },
  postCard: { padding: 16, marginBottom: 14 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#EFE8DC', alignItems: 'center', justifyContent: 'center' },
  personaBadge: { backgroundColor: '#F3ECE0', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  prodTagBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F8F3EB', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, marginTop: 12 },
  catMiniBadge: { backgroundColor: '#EFE8DC', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  reviewTagPill: { backgroundColor: '#F3ECE0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  bodyTxt: { fontSize: 15, lineHeight: 22, fontWeight: '400', color: HEISEI.colors.text, marginTop: 12 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F5EFE6', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  selectProdChip: { backgroundColor: '#F5EFE6', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, marginRight: 8, maxWidth: 185 },
  input: { backgroundColor: '#F5EFE6', borderRadius: 12, padding: 14, color: HEISEI.colors.text, fontSize: 15, fontWeight: '400' },
  chip: { borderRadius: 12, backgroundColor: '#F3ECE0', paddingVertical: 8, paddingHorizontal: 14, marginRight: 8 },
  starBtn: { padding: 4, alignItems: 'center', justifyContent: 'center' },
  btnCancel: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#EFE8DC', alignItems: 'center' },
  btnConfirm: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: HEISEI.colors.ink, alignItems: 'center' },
});