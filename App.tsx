import { AnimalKind } from './components/HeiseiUI';
type BadgeItem = {
  animal: AnimalKind;
  name: string;
  desc: string;
  value: number;
  target: number;
  tone: Tone;
  isUnlocked: boolean;
  progress: number;
};
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, PanResponder, Pressable,
  ScrollView, Share, StatusBar, StyleSheet, Text, TextInput, View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
WebBrowser.maybeCompleteAuthSession();
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';
import { Ionicons } from '@expo/vector-icons';

import {
  CAT_TONES, COMMUNITY_API_URL, CommunityPost, DEFAULT_CATEGORIES,
  getDaysLeft, getTodayStr, HEISEI, PERSONA_OPTIONS, Product,
  REVIEW_TAGS, Tab, Tone, TONE_BG
} from './theme';
import {
  CandyButton, CenterModal, HeiseiBackdrop, NavGlyph, OraclePaperModal,
  PastelCard, PixelBox, SearchPill, SheetModal, TamagotchiDevice, TamagotchiWidget
} from './components/HeiseiUI';
import { DailyOmikuji } from './components/DailyOmikuji';
import { OnboardingModal } from './components/OnboardingModal';

declare const require: any;
type ModalType = 'none' | 'productForm' | 'addCat' | 'expiry' | 'community';

const blankProduct = (cat = '口紅'): Omit<Product, 'id' | 'createdAt'> => ({
  brand: '', name: '', category: cat, tone: '暖色調', zone: 'A區',
  expiry: '', photo: '', notes: '', status: 'using', collections: ['日常必備'], liked: false
});

const blankReview = (productId = '') => ({
  productId, anonName: '', persona: '混肌代表', rating: 5, tags: [] as string[], text: ''
});

const formatPostTime = (iso: string) => {
  const d = new Date(iso);
  return !iso || Number.isNaN(d.getTime())
    ? '剛剛'
    : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const ProductRowCard = ({ p, onPress }: { p: Product; onPress: (p: Product) => void }) => (
  <Pressable onPress={() => onPress(p)} style={{ marginBottom: 10 }}>
    <PastelCard style={s.card}>
      <View style={s.photoFrame}>
        {p.photo ? <Image source={{ uri: p.photo }} style={s.thumb} /> : (
          <View style={[s.thumb, s.center]}><Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text></View>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.sub}>{p.brand} / {p.zone}</Text>
        <Text style={s.title}>{p.name}</Text>
        <Text style={s.sub}>{p.category} / {p.tone}</Text>
      </View>
      <View style={[s.statusPill, getDaysLeft(p.expiry) <= 30 && { backgroundColor: HEISEI.colors.pink }]}>
        <Text style={s.pillTxt}>{p.expiry || '無期限'}</Text>
      </View>
    </PastelCard>
  </Pressable>
);

const FlatTabs = <T extends string>({
  items, current, onChange
}: {
  items: readonly [T, string][]; current: T; onChange: (v: T) => void;
}) => (
  <View style={s.flatTabRow}>
    {items.map(([id, lbl]) => {
      const active = current === id;
      return (
        <Pressable key={id} onPress={() => onChange(id)} style={s.flatTabItem}>
          <Text style={[s.flatTabTxt, active && s.flatTabTxtActive]}>{lbl}</Text>
          {active && <View style={s.flatTabIndicator} />}
        </Pressable>
      );
    })}
  </View>
);

const PlusButton = ({ onPress }: { onPress: () => void }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [s.plusBtn, pressed && { transform: [{ scale: 0.94 }] }]}>
    <Ionicons name="add" size={20} color={HEISEI.colors.text} />
  </Pressable>
);

const getStorage = () => require('@react-native-async-storage/async-storage').default;

const getStorageKey = (logged: boolean, email: string) =>
  logged && email ? `NOVERDUE_DATA_${email.toLowerCase().trim()}` : 'NOVERDUE_DATA_GUEST';

const DEFAULT_COLLECTIONS = ['全部', '日常必備', '底妝精選', '晚間修護'];

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [collections, setCollections] = useState<string[]>(['全部', '日常必備', '底妝精選', '晚間修護']);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sub, setSub] = useState<{
    prod: 'all' | 'using' | 'finished' | 'liked';
    stat: 'badges' | 'charts';
    rec: 'mine' | 'community';
  }>({
    prod: 'all', stat: 'badges', rec: 'mine'
  });

  const [modal, setModal] = useState<ModalType>('none');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [form, setForm] = useState(blankProduct());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCol, setNewCol] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = useMemo(
    () => products.find(p => p.id === detailId) || null,
    [products, detailId]
  );
  const [reviewTarget, setReviewTarget] = useState<Product | null>(null);
  const [localReview, setLocalReview] = useState({ rating: 5, text: '' });
  const [selectedBadge, setSelectedBadge] = useState<BadgeItem | null>(null);

  const [activeCat, setActiveCat] = useState('全部');
  const [search, setSearch] = useState('');
  const [bonus, setBonus] = useState(0);
  const [lastCheckInDate, setLastCheckInDate] = useState('');

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [commState, setCommState] = useState({ loading: false, submitting: false, search: '', cat: '全部' });
  const [commForm, setCommForm] = useState(blankReview());

  const [auth, setAuth] = useState({
    logged: false, isReg: false, name: '', email: '', pass: '', api: 'https://noverdue-api.onrender.com', showApi: false
  });

  const [googleReq, googleRes, promptGoogleAsync] = Google.useAuthRequest({
  androidClientId: '109303327543-q55r57elj9hlr30g8u9bffjdq4nv3fj8.apps.googleusercontent.com',
  redirectUri: AuthSession.makeRedirectUri({
    scheme: 'net.noverdue.app',
  }),
  });
  useEffect(() => {
  if (googleRes?.type === 'success') {
    const accessToken = googleRes.authentication?.accessToken;
    if (accessToken) fetchGoogleUserInfo(accessToken);
  }
  }, [googleRes]);
  const storageKey = getStorageKey(auth.logged, auth.email);

  // 1. 重置畫面資料的輔助函式
  const resetUserData = () => {
    setProducts([]);
    setCollections(DEFAULT_COLLECTIONS);
    setCategories(DEFAULT_CATEGORIES);
    setBonus(0);
    setLastCheckInDate('');
    setLikedPostIds([]);
  };

// 2. 啟動或切換帳號（登入／登出）時，重新讀取對應帳號的本機資料
  useEffect(() => {
    let active = true;
    setIsLoaded(false);

    (async () => {
      try {
        const raw = await getStorage().getItem(storageKey);
        if (!active) return;

        if (!raw) {
          resetUserData();
          // 只有未登入且還沒看過引導時，才自動彈出新手引導
          if (!auth.logged && !hasSeenOnboarding) setShowOnboarding(true);
          return;
        }

        const d = JSON.parse(raw);
        setProducts(Array.isArray(d.products) ? d.products : []);
        setCollections(Array.isArray(d.collections) ? d.collections : DEFAULT_COLLECTIONS);
        setCategories(Array.isArray(d.categories) && d.categories.length ? d.categories : DEFAULT_CATEGORIES);
        setBonus(typeof d.bonus === 'number' ? d.bonus : 0);
        setLastCheckInDate(typeof d.lastCheckInDate === 'string' ? d.lastCheckInDate : '');
        setLikedPostIds(Array.isArray(d.likedPostIds) ? d.likedPostIds : []);
        if (d.hasSeenOnboarding) setHasSeenOnboarding(true);
      } catch {
        if (active) resetUserData();
      } finally {
        if (active) setIsLoaded(true);
      }
    })();

    return () => { active = false; };
  }, [storageKey]);

  // 3. 寫入時也存進對應帳號的 storageKey（要放在第 2 個的「下面」獨立出來）
  useEffect(() => {
    if (!isLoaded) return;
    getStorage().setItem(storageKey, JSON.stringify({
      products, collections, categories, bonus, lastCheckInDate, likedPostIds, hasSeenOnboarding
    })).catch(() => {});
  }, [isLoaded, storageKey, products, collections, categories, bonus, lastCheckInDate, likedPostIds, hasSeenOnboarding]);

  const fetchGoogleUserInfo = async (token: string) => {
    try {
      const res = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const user = await res.json();
      if (user.email) {
        setAuth(a => ({
          ...a,
          logged: true,
          email: user.email,
          name: user.name || user.email.split('@')[0],
        }));
        loadFromBackend(user.email); // 改為從後端讀取
      }
    } catch {
      Alert.alert('登入失敗', '無法取得 Google 帳號資料，請稍後再試');
    }
  };

  const loadFromBackend = async (targetEmail: string) => {
  try {
    const res = await fetch(
      `${auth.api.replace(/\/$/, '')}/api/products?email=${encodeURIComponent(targetEmail.trim())}`
    );
    const d = await res.json();
    if (d.success && Array.isArray(d.products)) {
      setProducts(d.products);
    }
  } catch {
    // 若後端尚未開通讀取 API，則靜默使用該帳號的本機快取
  }
};

  const checked = lastCheckInDate === getTodayStr();
  

  // 左右滑動切換子分頁手勢（強化手勢攔截）
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const swipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 15 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 15 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 35) return;
        const dir = g.dx < 0 ? 1 : -1;
        setSub(prev => {
          const cur = tabRef.current;
          if (cur === 'products') {
            const list: ('all' | 'using' | 'finished' | 'liked')[] = ['all', 'using', 'finished', 'liked'];
            const next = Math.max(0, Math.min(list.length - 1, list.indexOf(prev.prod) + dir));
            return { ...prev, prod: list[next] };
          }
          if (cur === 'stats') {
            const list: ('badges' | 'charts')[] = ['badges', 'charts'];
            const next = Math.max(0, Math.min(list.length - 1, list.indexOf(prev.stat) + dir));
            return { ...prev, stat: list[next] };
          }
          if (cur === 'records') {
            const list: ('mine' | 'community')[] = ['mine', 'community'];
            const next = Math.max(0, Math.min(list.length - 1, list.indexOf(prev.rec) + dir));
            return { ...prev, rec: list[next] };
          }
          return prev;
        });
      }
    })
  ).current;


  const postSheet = (body: object) =>
    fetch(COMMUNITY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });

  const fetchCommunityPosts = async () => {
    setCommState(st => ({ ...st, loading: true }));
    try {
      const json = await (await fetch(COMMUNITY_API_URL)).json();
      if (json.success && Array.isArray(json.data)) setPosts(json.data);
    } catch {
      Alert.alert('連線提示', '暫時無法讀取雲端評論，請確認網路連線後再試');
    } finally {
      setCommState(st => ({ ...st, loading: false }));
    }
  };

  useEffect(() => {
    if (tab === 'records' && sub.rec === 'community') fetchCommunityPosts();
  }, [tab, sub.rec]);

  const openProductForm = (target?: Product) => {
    setEditingId(target ? target.id : null);
    setForm(target ? { ...target } : blankProduct(activeCat !== '全部' ? activeCat : categories[0] || '口紅'));
    setModal('productForm');
  };

  const openCommunityForm = () => {
    if (!products.length) {
      return Alert.alert('化妝櫃還是空的喔', '請先新增至少一件商品，才能選擇商品發表實測評論！', [
        { text: '取消', style: 'cancel' },
        { text: '前往新增', onPress: () => openProductForm() }
      ]);
    }
    setCommForm(blankReview(products[0].id));
    setModal('community');
  };

  const handlePublishReview = async () => {
    const targetProd = products.find(p => p.id === commForm.productId);
    if (!targetProd) return Alert.alert('請選擇要評論的商品');
    if (!commForm.text.trim()) return Alert.alert('請填寫總評論心得');

    setCommState(st => ({ ...st, submitting: true }));
    const payload = {
      id: Date.now().toString(),
      anonName: commForm.anonName.trim() || '匿名美妝控',
      persona: commForm.persona,
      brand: targetProd.brand,
      name: targetProd.name,
      category: targetProd.category,
      rating: commForm.rating,
      tags: commForm.tags,
      text: commForm.text.trim()
    };

    try {
      const json = await (await postSheet(payload)).json();
      if (json.success) {
        setPosts(prev => [{ ...payload, timestamp: new Date().toISOString(), likes: 0 }, ...prev]);
        setModal('none');
        Alert.alert('發佈成功', '你的匿名實測已儲存至雲端社群牆！');
      } else {
        Alert.alert('發佈失敗', 'Google 試算表寫入異常，請稍後再試');
      }
    } catch {
      Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
    } finally {
      setCommState(st => ({ ...st, submitting: false }));
    }
  };

  const handleLikePost = (post: CommunityPost) => {
    const liked = likedPostIds.includes(post.id);
    const delta = liked ? -1 : 1;
    setLikedPostIds(prev => (liked ? prev.filter(id => id !== post.id) : [...prev, post.id]));
    setPosts(prev => prev.map(p => (p.id === post.id ? { ...p, likes: Math.max(0, p.likes + delta) } : p)));
    postSheet({ action: 'like', id: post.id, delta }).catch(() => {});
  };

  const syncBackend = async (path: '/api/sync' | '/api/test-notify', targetEmail = auth.email, list = products, silent = false) => {
    try {
      const r = await fetch(`${auth.api.replace(/\/$/, '')}${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail.trim(), products: list })
      });
      const d = await r.json();
      if (!silent) Alert.alert(d.success ? '完成' : '提示', d.message || '雲端同步完成');
    } catch {
      if (!silent) Alert.alert('已登入本機模式', '若需自動寄信提醒，請確認電腦後端已啟動並設定正確 IP。');
    }
  };

  const handleLogin = (provider?: string) => {
    const mail = provider ? `${provider.toLowerCase()}_user@gmail.com` : auth.email.trim();
    if (!provider && (!mail.includes('@') || auth.pass.length < 4)) {
      return Alert.alert('帳號或密碼格式錯誤', '請輸入有效 Email 與至少 4 碼密碼');
    }
    setAuth(a => ({ ...a, logged: true, email: mail, name: a.name.trim() || mail.split('@')[0] }));
    loadFromBackend(mail); // 改為從後端讀取
  };

  const saveProduct = () => {
    if (!form.brand.trim() || !form.name.trim()) return Alert.alert('請填寫品牌與品名');
    const next: Product[] = editingId
      ? products.map(p => (p.id === editingId ? { ...p, ...form } : p))
      : [{ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() }, ...products];
    setProducts(next);
    if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
    setModal('none');
    setEditingId(null);
  };

  const handleDeleteCategory = (cat: string) => {
    if (categories.length <= 1) {
      return Alert.alert('無法刪除', '至少需要保留一個分類喔！');
    }
    const count = products.filter(p => p.category === cat).length;
    const msg = count > 0
      ? `「${cat}」目前還有 ${count} 件商品。刪除分類後，商品仍會保留在化妝櫃的「全部」清單中，確定要刪除嗎？`
      : `確定要刪除「${cat}」分類嗎？`;

    Alert.alert('刪除分類', msg, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: () => {
          setCategories(prev => prev.filter(c => c !== cat));
          setCollections(prev => prev.filter(c => c !== cat));
          if (activeCat === cat) setActiveCat('全部');
        }
      }
    ]);
  };

  const capturePhoto = async (mode: 'camera' | 'library') => {
    try {
      const perm = mode === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') return Alert.alert('需要權限', '請至手機設定允許存取相機或相簿');
      const res = mode === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (!res.canceled && res.assets?.[0]) setForm(prev => ({ ...prev, photo: res.assets[0].uri }));
    } catch {
      Alert.alert('無法開啟相機或相簿');
    }
  };

  const using = products.filter(p => p.status === 'using');
  const finished = products.filter(p => p.status === 'finished');
  const pending = using.filter(p => getDaysLeft(p.expiry) <= 30);
  const rated = products.filter(p => typeof p.rating === 'number');
  const avg = rated.length ? (rated.reduce((sum, p) => sum + (p.rating || 0), 0) / rated.length).toFixed(1) : '0.0';

  const badges = useMemo(() => {
    const countCat = (c: string) => products.filter(p => p.category === c).length;
    return [
      { animal: 'cat' as const, name: '初入美妝', desc: '收藏第 1 件商品', value: products.length, target: 1, tone: 'pink' as const },
      { animal: 'dog' as const, name: '底妝研究員', desc: '收藏 5 件底妝', value: countCat('粉底液'), target: 5, tone: 'melon' as const },
      { animal: 'fox' as const, name: '唇彩控', desc: '收藏 5 件口紅', value: countCat('口紅'), target: 5, tone: 'pink' as const },
      { animal: 'hamster' as const, name: '腮紅收藏家', desc: '收藏 5 件腮紅', value: countCat('腮紅'), target: 5, tone: 'yellow' as const },
      { animal: 'owl' as const, name: '眼妝玩家', desc: '收藏 5 盤眼影', value: countCat('眼影盤'), target: 5, tone: 'lilac' as const },
      { animal: 'bird' as const, name: '心得編輯', desc: '完成 5 筆評分心得', value: products.filter(p => Number(p.rating) > 0 && String(p.review || '').trim()).length, target: 5, tone: 'sky' as const },
      { animal: 'pig' as const, name: '整理達人', desc: '建立 3 個自訂分類', value: collections.filter(c => c !== '全部').length, target: 3, tone: 'melon' as const },
      { animal: 'crab' as const, name: '美妝典藏家', desc: '收藏總數達 30 件', value: products.length, target: 30, tone: 'yellow' as const }
    ].map(b => ({ ...b, isUnlocked: b.value >= b.target, progress: Math.min(100, Math.round((b.value / b.target) * 100)) }));
  }, [products, collections]);

  const unlocked = badges.filter(b => b.isUnlocked).length;
  const exp = products.length * 15 + finished.length * 30 + unlocked * 25 + bonus;
  const lv = Math.floor(exp / 100) + 1;
  const lvTitle = ['哈密瓜汽水兔', '四葉草幸運兔', '粉彩星星兔', '平成美妝女王'][Math.min(lv - 1, 3)];

  const visibleProducts = products.filter(p =>
    (sub.prod === 'all' || (sub.prod === 'liked' ? Boolean(p.liked) : p.status === sub.prod)) &&
    (activeCat === '全部' || p.category === activeCat) &&
    (!search || `${p.brand}${p.name}${p.category}`.toLowerCase().includes(search.toLowerCase()))
  );

  const visiblePosts = posts.filter(p => {
    const q = commState.search.trim().toLowerCase();
    return (commState.cat === '全部' || p.category === commState.cat) &&
      (!q || `${p.brand} ${p.name} ${p.category} ${p.anonName} ${p.persona} ${p.tags.join(' ')} ${p.text}`.toLowerCase().includes(q));
  });

  return (
    <SafeAreaProvider>
      <View style={s.safe}>
        <HeiseiBackdrop />
        <SafeAreaView edges={['top', 'bottom']}>
          <View style={{ height: '100%' }}>
            <StatusBar barStyle="dark-content" />

            {/* 頂部區域：首頁為「靠左大標題＋加號」；其他頁為「無框滑動文字標籤＋加號」 */}
            <View style={s.topBar}>
              {tab === 'dashboard' && <Text style={s.homeTitle}>首頁</Text>}
              {tab === 'products' && (
                <FlatTabs
                  items={[['all', '全部'], ['using', '使用中'], ['finished', '已空瓶'], ['liked', '最愛']]}
                  current={sub.prod}
                  onChange={prod => setSub(v => ({ ...v, prod }))}
                />
              )}
              {tab === 'stats' && (
                <FlatTabs
                  items={[['badges', '徽章'], ['charts', '統計']]}
                  current={sub.stat}
                  onChange={stat => setSub(v => ({ ...v, stat }))}
                />
              )}
              {tab === 'records' && (
                <FlatTabs
                  items={[['mine', '我的'], ['community', '社群']]}
                  current={sub.rec}
                  onChange={rec => setSub(v => ({ ...v, rec }))}
                />
              )}
              {tab === 'profile' && <Text style={s.homeTitle}>我的</Text>}
              <PlusButton onPress={() => openProductForm()} />
            </View>

            <View style={{ flex: 1 }} {...swipeResponder.panHandlers}>
              <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 88 }}>
                {/* 1. 首頁 */}
                {tab === 'dashboard' && (
                  <>
                    <TamagotchiWidget
                      lv={lv} title={lvTitle} exp={exp} checked={checked}
                      onCheckIn={() => {
                        if (!checked) {
                          setLastCheckInDate(getTodayStr());
                          setBonus(b => b + 20);
                          Alert.alert('+20 EXP', '小兔精靈餵養完成！');
                        }
                      }}
                    />
                    <View style={s.grid}>
                      {([
                        ['使用中', using.length, 'melon', () => { setSub(v => ({ ...v, prod: 'using' })); setTab('products'); }],
                        ['30天到期', pending.length, 'pink', () => setModal('expiry')],
                        ['已空瓶', finished.length, 'yellow', () => { setSub(v => ({ ...v, prod: 'finished' })); setTab('products'); }],
                        ['平均評分', avg, 'lilac', () => setTab('records')]
                      ] as [string, string | number, Tone, () => void][]).map(([k, v, t, onTap]) => (
                        <Pressable key={k} onPress={onTap} style={({ pressed }) => [{ width: '48%' }, pressed && { transform: [{ scale: 0.96 }] }]}>
                          <PastelCard tone={t} style={[s.statBox, { width: '100%' }]}>
                            <Text style={s.sub}>{k}</Text>
                            <Text style={s.num}>{v}</Text>
                          </PastelCard>
                        </Pressable>
                      ))}
                    </View>
                    <DailyOmikuji cosmetics={using} onOpenProduct={p => setDetailId(p.id)} onGoAdd={() => openProductForm()} />
                  </>
                )}

                {/* 2. 我的化妝櫃 */}
                {tab === 'products' && (
                  <>
                    <SearchPill value={search} onChangeText={setSearch} placeholder="搜尋商品或分類..." />

                    <View style={s.secRow}>
                      <Text style={s.secTitle}>✦ 我的分類</Text>
                      <Pressable onPress={() => { setNewCol(''); setModal('addCat'); }} style={s.addCatPill}>
                        <Text style={s.pillTxt}>編輯</Text>
                      </Pressable>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 16 }}>
                      {categories.map((cat, idx) => {
                        const isSelected = activeCat === cat;
                        return (
                          <Pressable
                            key={cat}
                            onPress={() => setActiveCat(prev => (prev === cat ? '全部' : cat))}
                            onLongPress={() => handleDeleteCategory(cat)}
                            delayLongPress={350}
                            style={[{ width: '31.6%' }, isSelected && { transform: [{ translateY: -2 }] }]}
                          >
                            <PixelBox innerStyle={[s.catFill, { backgroundColor: isSelected ? HEISEI.colors.cream : TONE_BG[CAT_TONES[idx % CAT_TONES.length]] }]}>
                              <Text style={s.title} numberOfLines={1}>{cat}</Text>
                              <Text style={s.sub}>({products.filter(p => p.category === cat).length})</Text>
                            </PixelBox>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View style={s.secRow}>
                      <Text style={s.secTitle}>✦ {activeCat === '全部' ? '全部單品' : activeCat}</Text>
                      {activeCat !== '全部' && <Pressable onPress={() => setActiveCat('全部')}><Text style={s.sub}>查看全部</Text></Pressable>}
                    </View>

                    {visibleProducts.length ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                        {visibleProducts.map(p => {
                          const isFinished = p.status === 'finished';
                          const isSoon = !isFinished && getDaysLeft(p.expiry) <= 30;
                          return (
                            <Pressable key={p.id} onPress={() => setDetailId(p.id)} style={s.prodCard}>
                              <View style={s.prodImgBox}>
                                {p.photo ? <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} /> : (
                                  <View style={[s.prodInitialBox, { backgroundColor: p.tone === '冷色調' ? HEISEI.colors.lilac : HEISEI.colors.melon }]}>
                                    <Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                                  </View>
                                )}
                                <Pressable
                                  onPress={e => { e.stopPropagation?.(); setProducts(prev => prev.map(x => (x.id === p.id ? { ...x, liked: !x.liked } : x))); }}
                                  style={s.favCircle}
                                >
                                  <Ionicons name={p.liked ? 'heart' : 'heart-outline'} size={14} color={p.liked ? HEISEI.colors.danger : HEISEI.colors.text} />
                                </Pressable>
                              </View>
                              <Text style={s.sub} numberOfLines={1}>{p.brand} / {p.category}</Text>
                              <Text style={[s.title, { marginVertical: 3 }]} numberOfLines={1}>{p.name}</Text>
                              <View style={s.row}>
                                <Text style={s.txt}>{p.zone}</Text>
                                <View style={[s.statusPill, isFinished && { backgroundColor: HEISEI.colors.yellow }, isSoon && { backgroundColor: HEISEI.colors.pink }]}>
                                  <Text style={s.pillTxt}>{isFinished ? '已空瓶' : (p.expiry || '使用中')}</Text>
                                </View>
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <PastelCard style={s.box}><Text style={[s.muted, { textAlign: 'center', paddingVertical: 14 }]}>尚無符合條件的商品，點擊右上角 + 新增單品</Text></PastelCard>
                    )}
                  </>
                )}

                {/* 3. 使用紀錄與徽章 */}
                {tab === 'stats' && (
                  sub.stat === 'badges' ? (
                    <View style={s.grid}>
                      {badges.map(b => (
                        <Pressable
                          key={b.name}
                          onPress={() => setSelectedBadge(b)}
                          style={({ pressed }) => [
                            s.badgeSlot,
                            { opacity: b.isUnlocked ? 1 : 0.35 },
                            pressed && { transform: [{ scale: 0.94 }] }
                          ]}
                        >
                          <TamagotchiDevice tone={b.tone} animal={b.animal} scale={b.isUnlocked ? 1.05 : 0.85} dim={!b.isUnlocked} />
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <>
                      <View style={s.grid}>
                        {([
                          ['建檔總數', products.length, 'sky'],
                          ['空瓶率', `${products.length ? Math.round((finished.length / products.length) * 100) : 0}%`, 'melon'],
                          ['到期提醒', pending.length, 'pink'],
                          ['均分', avg, 'yellow']
                        ] as [string, string | number, Tone][]).map(([k, v, t]) => (
                          <PastelCard key={k} tone={t} style={s.statBox}><Text style={s.sub}>{k}</Text><Text style={s.num}>{v}</Text></PastelCard>
                        ))}
                      </View>
                      <Text style={s.secTitle}>已空瓶使用紀錄</Text>
                      {finished.length ? finished.map(p => <ProductRowCard key={p.id} p={p} onPress={x => setDetailId(x.id)} />) : (
                        <PastelCard style={s.box}><Text style={s.muted}>尚未有空瓶紀錄，可在商品詳細資料中標記空瓶</Text></PastelCard>
                      )}
                    </>
                  )
                )}

                {/* 4. 評價與靈感 */}
                {tab === 'records' && (
                  sub.rec === 'mine' ? (
                    <>
                      <Text style={[s.secTitle, { marginBottom: 8 }]}>已評價與空瓶單品（點擊編輯評價）</Text>
                      {products.filter(p => p.status === 'finished' || !!p.rating || !!p.review).length ? (
                        products.filter(p => p.status === 'finished' || !!p.rating || !!p.review).map(p => (
                          <View key={p.id} style={{ marginBottom: 10 }}>
                            <ProductRowCard p={p} onPress={x => setDetailId(x.id)} />
                            <Pressable
                              onPress={() => { setReviewTarget(p); setLocalReview({ rating: p.rating || 5, text: p.review || '' }); }}
                              style={s.reviewStrip}
                            >
                              <Text style={s.txt}>評分 {p.rating || 0}/5 / {p.review || '點擊撰寫使用評價'}</Text>
                            </Pressable>
                          </View>
                        ))
                      ) : (
                        <PastelCard style={s.box}><Text style={s.muted}>點擊任一商品的「心得」按鈕即可建立個人評價紀錄</Text></PastelCard>
                      )}
                    </>
                  ) : (
                    <>
                      <SearchPill value={commState.search} onChangeText={t => setCommState(st => ({ ...st, search: t }))} placeholder="搜尋品牌、品名、標籤或心得..." />
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                        {['全部', ...categories].map(cat => (
                          <Pressable key={cat} onPress={() => setCommState(st => ({ ...st, cat }))} style={[s.chipPill, commState.cat === cat && s.chipPillActive, { marginRight: 7 }]}>
                            <Text style={[s.chipTxt, commState.cat === cat && s.chipTxtActive]}>{cat}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>

                      <View style={[s.row, { marginBottom: 10 }]}>
                        <Text style={s.secTitle}>✦ 匿名實測 ({visiblePosts.length})</Text>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <CandyButton small tone="cream" label={commState.loading ? '讀取中...' : '重新整理'} onPress={fetchCommunityPosts} />
                          <CandyButton small tone="melon" label="+ 發表實測" onPress={openCommunityForm} />
                        </View>
                      </View>

                      {commState.loading && !posts.length ? (
                        <PastelCard style={[s.box, { alignItems: 'center', paddingVertical: 28 }]}>
                          <ActivityIndicator color={HEISEI.colors.text} />
                          <Text style={[s.sub, { marginTop: 8 }]}>正在從雲端讀取最新實測評論...</Text>
                        </PastelCard>
                      ) : visiblePosts.length ? (
                        visiblePosts.map(c => {
                          const isLiked = likedPostIds.includes(c.id);
                          return (
                            <PastelCard key={c.id} tone="cream" style={s.postCard}>
                              <View style={s.authorRow}>
                                <View style={s.avatarCircle}><Text style={s.title}>{(c.anonName || '匿').slice(0, 1)}</Text></View>
                                <View style={{ flex: 1 }}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Text style={s.title}>{c.anonName || '匿名美妝控'}</Text>
                                    <View style={s.personaBadge}><Text style={s.pillTxt}>{c.persona || '混肌代表'}</Text></View>
                                  </View>
                                  <Text style={s.sub}>{formatPostTime(c.timestamp)}</Text>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 2 }}>
                                  {[1, 2, 3, 4, 5].map(n => (
                                    <Ionicons key={n} name={n <= c.rating ? 'star' : 'star-outline'} size={14} color={n <= c.rating ? '#F4C64E' : '#B6CFD6'} />
                                  ))}
                                </View>
                              </View>
                              <View style={s.prodTagBox}>
                                <View style={s.catMiniBadge}><Text style={s.pillTxt}>{c.category}</Text></View>
                                <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>{c.brand} · {c.name}</Text>
                              </View>
                              {!!c.tags?.length && (
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                                  {c.tags.map(t => <View key={t} style={s.reviewTagPill}><Text style={s.pillTxt}>#{t}</Text></View>)}
                                </View>
                              )}
                              <Text style={s.bodyTxt}>{c.text}</Text>
                              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
                                <Pressable onPress={() => handleLikePost(c)} style={[s.likeBtn, isLiked && { backgroundColor: 'rgba(246, 180, 200, 0.65)' }]}>
                                  <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={13} color={isLiked ? HEISEI.colors.danger : HEISEI.colors.text} />
                                  <Text style={s.pillTxt}>有幫助 {c.likes}</Text>
                                </Pressable>
                              </View>
                            </PastelCard>
                          );
                        })
                      ) : (
                        <PastelCard style={s.box}>
                          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 16 }]}>目前還沒有符合條件的實測評論{'\n'}點擊右上角「+ 發表實測」搶先分享第一篇心得！</Text>
                        </PastelCard>
                      )}
                    </>
                  )
                )}

                {/* 5. 我的通行證 */}
                {tab === 'profile' && (!auth.logged ? (
                  <PastelCard style={{ padding: 20, marginTop: 4 }}>
                    <View style={{ alignItems: 'center', marginBottom: 18 }}>
                      <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: 2, color: HEISEI.colors.text }}>NOVERDUE</Text>
                      <Text style={[s.sub, { marginTop: 6, textAlign: 'center' }]}>登入開啟雲端化妝櫃與 30 天到期自動寄信提醒</Text>
                    </View>
                    {auth.isReg && <TextInput value={auth.name} onChangeText={v => setAuth({ ...auth, name: v })} placeholder="顯示暱稱" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginBottom: 10 }]} />}
                    <TextInput value={auth.email} onChangeText={v => setAuth({ ...auth, email: v })} placeholder="Gmail 信箱" placeholderTextColor={HEISEI.colors.textMuted} keyboardType="email-address" autoCapitalize="none" style={[s.input, { marginBottom: 10 }]} />
                    <TextInput value={auth.pass} onChangeText={v => setAuth({ ...auth, pass: v })} placeholder="密碼（至少 4 碼）" placeholderTextColor={HEISEI.colors.textMuted} secureTextEntry style={s.input} />
                    <CandyButton tone="melon" label={auth.isReg ? '註冊並登入' : '登入帳號'} style={{ marginTop: 14 }} onPress={() => handleLogin()} />
                    <CandyButton tone="cream" label="透過 Apple 帳號繼續" style={{ marginTop: 12, marginBottom: 8 }} onPress={() => handleLogin('Apple')} />
                    <CandyButton tone="pink" label="透過 Google 帳號繼續" disabled={!googleReq} onPress={() => promptGoogleAsync()} />
                    <Pressable onPress={() => setAuth({ ...auth, isReg: !auth.isReg })} style={{ marginTop: 18, alignItems: 'center' }}>
                      <Text style={s.sub}>{auth.isReg ? '已經有帳號了？立即登入' : '還沒有帳號嗎？註冊新帳號'}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setShowOnboarding(true)}
                      style={{ marginTop: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: HEISEI.colors.glassBlue, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 14, paddingVertical: 6 }}
                    >
                      <Ionicons name="help-circle-outline" size={14} color={HEISEI.colors.text} />
                      <Text style={s.pillTxt}>重新觀看新手引導</Text>
                    </Pressable>
                  </PastelCard>
                ) : (
                  <>
                    <PastelCard tone="yellow" style={{ padding: 16, marginBottom: 14 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                        <View style={[s.avatarCircle, { width: 56, height: 56, backgroundColor: HEISEI.colors.cream }]}>
                          <Text style={{ color: HEISEI.colors.text, fontSize: 18, fontWeight: '800' }}>{auth.name.slice(0, 2).toUpperCase()}</Text>
                        </View>
                        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around' }}>
                          {([[products.length, '單品'], [finished.length, '空瓶'], [unlocked, '徽章']] as [number, string][]).map(([n, l]) => (
                            <View key={l} style={{ alignItems: 'center' }}>
                              <Text style={{ color: HEISEI.colors.text, fontSize: 20, fontWeight: '800' }}>{n}</Text>
                              <Text style={s.sub}>{l}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                      <Text style={[s.title, { fontSize: 16, marginTop: 12 }]}>{auth.name}</Text>
                      <Text style={s.sub}>{auth.email} / Lv.{lv} {lvTitle}</Text>
                    </PastelCard>

                    <PastelCard style={s.box}>
                      {([
                        ['立即同步化妝櫃至雲端', () => syncBackend('/api/sync')],
                        ['發送 30 天到期提醒測試信', () => syncBackend('/api/test-notify')],
                        ['匯出備份 JSON', () => Share.share({ message: JSON.stringify({ email: auth.email, products, collections, categories }) })],
                        ['重新觀看新手引導', () => setShowOnboarding(true)],
                        [`設定後端伺服器 IP（目前 ${auth.api}）`, () => setAuth({ ...auth, showApi: !auth.showApi })]
                      ] as [string, () => void][]).map(([label, action], i) => (
                        <Pressable key={label} style={s.aiRow} onPress={action}>
                          <Text style={i === 4 ? s.sub : s.txt}>{label}</Text>
                        </Pressable>
                      ))}
                      {auth.showApi && <TextInput value={auth.api} onChangeText={v => setAuth({ ...auth, api: v })} placeholder="https://noverdue-api.onrender.com" placeholderTextColor={HEISEI.colors.textMuted} autoCapitalize="none" style={[s.input, { marginTop: 8 }]} />}
                      <Pressable style={[s.aiRow, { borderBottomWidth: 0 }]} onPress={() => setAuth({ ...auth, logged: false })}>
                        <Text style={{ color: HEISEI.colors.danger, fontSize: 13, fontWeight: '800' }}>登出帳號</Text>
                      </Pressable>
                    </PastelCard>
                  </>
                ))}
              </ScrollView>
            </View>

            {/* 底部導覽列 */}
            <PixelBox style={s.navDockOuter} innerStyle={s.navDockInner}>
              {(['dashboard', 'products', 'stats', 'records', 'profile'] as Tab[]).map(id => (
                <Pressable key={id} onPress={() => setTab(id)} style={[s.navItem, tab === id && s.navItemActive]}>
                  <NavGlyph id={id} active={tab === id} />
                </Pressable>
              ))}
            </PixelBox>
          </View>

          {/* 彈窗 A：新增 / 編輯商品 */}
          <SheetModal visible={modal === 'productForm'} onClose={() => setModal('none')} title={`✦ ${editingId ? '編輯商品' : '新增商品'}`}>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <Pressable
                onPress={() => Alert.alert('加入商品照片', '請選擇照片來源', [
                  { text: '相機拍照', onPress: () => capturePhoto('camera') },
                  { text: '從相簿選擇', onPress: () => capturePhoto('library') },
                  { text: '取消', style: 'cancel' }
                ])}
                style={s.photoDrop}
              >
                {form.photo ? <Image source={{ uri: form.photo }} style={{ width: '100%', height: '100%' }} /> : (
                  <View style={{ alignItems: 'center' }}>
                    <Ionicons name="camera-outline" size={24} color={HEISEI.colors.text} />
                    <Text style={[s.sub, { marginTop: 4 }]}>上傳照片</Text>
                  </View>
                )}
              </Pressable>
              <View style={{ flex: 1, gap: 8 }}>
                <TextInput value={form.brand} onChangeText={v => setForm({ ...form, brand: v })} placeholder="品牌（如 CHANEL）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { paddingVertical: 9 }]} />
                <TextInput value={form.name} onChangeText={v => setForm({ ...form, name: v })} placeholder="商品名稱..." placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { paddingVertical: 9 }]} />
                <TextInput value={form.expiry} onChangeText={v => setForm({ ...form, expiry: v })} placeholder="效期 YYYY-MM-DD（選填）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { paddingVertical: 9 }]} />
              </View>
            </View>
            <TextInput value={form.notes} onChangeText={v => setForm({ ...form, notes: v })} placeholder="備註（選填）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 8, paddingVertical: 9 }]} />
            <Text style={s.secLabel}>選擇分類</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories.map(c => (
                <Pressable key={c} onPress={() => setForm({ ...form, category: c })} style={[s.chip, form.category === c && s.chipOn]}>
                  <Text style={s.pillTxt}>{c}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              {(['A區', 'B區', 'C區'] as const).map(z => (
                <Pressable key={z} onPress={() => setForm({ ...form, zone: z })} style={[s.chip, form.zone === z && s.chipOn]}><Text style={s.pillTxt}>{z}</Text></Pressable>
              ))}
              {(['暖色調', '冷色調'] as const).map(t => (
                <Pressable key={t} onPress={() => setForm({ ...form, tone: t })} style={[s.chip, form.tone === t && s.chipOn]}><Text style={s.pillTxt}>{t}</Text></Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <Pressable onPress={() => setModal('none')} style={s.btnCancel}><Text style={s.title}>取消</Text></Pressable>
              <Pressable onPress={saveProduct} style={s.btnConfirm}><Text style={[s.title, { color: HEISEI.colors.cream }]}>儲存</Text></Pressable>
            </View>
          </SheetModal>

          {/* 彈窗 B：發表匿名實測評論 */}
          <SheetModal visible={modal === 'community'} onClose={() => setModal('none')} title="✦ 發表匿名實測評論" maxHeight="88%">
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
              <Text style={s.secLabel}>1. 選擇要評論的化妝櫃單品</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
                {products.map(p => {
                  const isSel = commForm.productId === p.id;
                  return (
                    <Pressable key={p.id} onPress={() => setCommForm(f => ({ ...f, productId: p.id }))} style={[s.selectProdChip, isSel && { backgroundColor: HEISEI.colors.ink, borderColor: HEISEI.colors.ink }]}>
                      <Text style={[s.sub, isSel && { color: HEISEI.colors.cream }]}>{p.category}</Text>
                      <Text style={[s.title, isSel && { color: HEISEI.colors.cream }]} numberOfLines={1}>{p.brand} {p.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Text style={s.secLabel}>2. 設定匿名身分（Dcard 風格）</Text>
              <TextInput value={commForm.anonName} onChangeText={v => setCommForm(f => ({ ...f, anonName: v }))} placeholder="自訂匿名暱稱（留空則顯示「匿名美妝控」）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginBottom: 8 }]} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {PERSONA_OPTIONS.map(p => (
                  <Pressable key={p} onPress={() => setCommForm(f => ({ ...f, persona: p }))} style={[s.chip, commForm.persona === p && { backgroundColor: HEISEI.colors.pink }]}>
                    <Text style={s.pillTxt}>{p}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={s.secLabel}>3. 整體推薦星級（{commForm.rating} / 5 星）</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <Pressable key={n} onPress={() => setCommForm(f => ({ ...f, rating: n }))} style={[s.starSquircle, n <= commForm.rating && { backgroundColor: HEISEI.colors.yellow }]}>
                    <Ionicons name={n <= commForm.rating ? 'star' : 'star-outline'} size={20} color={n <= commForm.rating ? '#D99E1E' : HEISEI.colors.textMuted} />
                  </Pressable>
                ))}
              </View>
              <Text style={s.secLabel}>4. 選擇實測感受標籤（可多選）</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {REVIEW_TAGS.map(tag => {
                  const active = commForm.tags.includes(tag);
                  return (
                    <Pressable key={tag} onPress={() => setCommForm(f => ({ ...f, tags: active ? f.tags.filter(t => t !== tag) : [...f.tags, tag] }))} style={[s.chip, active && { backgroundColor: HEISEI.colors.sky }]}>
                      <Text style={s.pillTxt}>#{tag}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={s.secLabel}>5. 撰寫總評論心得</Text>
              <TextInput value={commForm.text} onChangeText={v => setCommForm(f => ({ ...f, text: v }))} placeholder="分享質地、持妝度、顯色度或是否會回購..." placeholderTextColor={HEISEI.colors.textMuted} multiline numberOfLines={4} textAlignVertical="top" style={[s.input, { minHeight: 92 }]} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 10 }}>
                <Pressable onPress={() => setModal('none')} style={s.btnCancel}><Text style={s.title}>取消</Text></Pressable>
                <Pressable onPress={handlePublishReview} disabled={commState.submitting} style={[s.btnConfirm, commState.submitting && { opacity: 0.6 }]}>
                  <Text style={[s.title, { color: HEISEI.colors.cream }]}>{commState.submitting ? '發佈中...' : '送出匿名評論'}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </SheetModal>

          {/* 彈窗 C：編輯分類（新增 / 刪除） */}
          <CenterModal visible={modal === 'addCat'} onClose={() => setModal('none')} title="編輯商品分類" rightLabel="完成">
            {/* 新增區 */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 14, alignItems: 'center' }}>
              <TextInput
                value={newCol}
                onChangeText={setNewCol}
                placeholder="輸入新分類名稱（如：香氛）"
                placeholderTextColor={HEISEI.colors.textMuted}
                style={[s.input, { flex: 1, paddingVertical: 10 }]}
              />
              <CandyButton
                small
                tone="melon"
                label="新增"
                onPress={() => {
                  const t = newCol.trim();
                  if (!t) return;
                  if (categories.includes(t)) {
                    return Alert.alert('提示', `已經有「${t}」這個分類囉！`);
                  }
                  setCategories(prev => [...prev, t]);
                  setCollections(prev => (prev.includes(t) ? prev : [...prev, t]));
                  setNewCol('');
                }}
              />
            </View>

            {/* 刪除區（現有分類清單） */}
            <Text style={[s.sub, { marginBottom: 8 }]}>現有分類（點擊右側即可刪除）</Text>
            <ScrollView style={{ maxHeight: 240 }}>
              {categories.map(cat => {
                const count = products.filter(p => p.category === cat).length;
                return (
                  <View key={cat} style={s.editCatRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.title}>{cat}</Text>
                      <Text style={s.sub}>{count} 件商品</Text>
                    </View>
                    <Pressable
                      onPress={() => handleDeleteCategory(cat)}
                      style={s.delCatBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color={HEISEI.colors.danger} />
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </CenterModal>

          {/* 彈窗 D：30天內到期提醒 */}
          <CenterModal visible={modal === 'expiry'} onClose={() => setModal('none')} title={`30天內到期 (${pending.length})`}>
            <ScrollView style={{ maxHeight: 300, marginVertical: 12 }}>
              {pending.length ? pending.map(p => (
                <Pressable key={p.id} onPress={() => { setModal('none'); setDetailId(p.id); }} style={[s.prodTagBox, { marginBottom: 8 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.sub}>{getDaysLeft(p.expiry) < 0 ? `已過期 ${Math.abs(getDaysLeft(p.expiry))} 天` : `剩餘 ${getDaysLeft(p.expiry)} 天`} · {p.zone}</Text>
                    <Text style={s.title}>{p.brand} {p.name}</Text>
                  </View>
                  <Text style={{ color: HEISEI.colors.danger, fontSize: 11, fontWeight: '800' }}>{p.expiry}</Text>
                </Pressable>
              )) : (
                <Text style={[s.muted, { textAlign: 'center', paddingVertical: 20 }]}>目前無 30 天內即將過期的商品</Text>
              )}
            </ScrollView>
            <CandyButton tone="melon" label="我知道了" onPress={() => setModal('none')} />
          </CenterModal>

          {/* 彈窗 E：商品詳情 */}
          <SheetModal visible={!!detail} onClose={() => setDetailId(null)} bg={HEISEI.colors.bgSoft}>
            {detail && (
              <>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.brand}>{detail.brand} / {detail.zone}</Text>
                    <Text style={s.h1}>{detail.name}</Text>
                  </View>
                  <CandyButton small tone="pink" label="關閉" onPress={() => setDetailId(null)} />
                </View>
                {!!detail.photo && (
                  <View style={[s.photoFrame, { width: '100%', height: 150, marginVertical: 10 }]}>
                    <Image source={{ uri: detail.photo }} style={{ width: '100%', height: '100%' }} />
                  </View>
                )}
                <View style={[s.grid, { marginTop: 10 }]}>
                  {([['分類', detail.category], ['色調', detail.tone], ['效期', detail.expiry || '無期限'], ['狀態', detail.status === 'finished' ? '已空瓶' : '使用中']] as [string, string][]).map(([k, v]) => (
                    <View key={k} style={s.specItem}><Text style={s.sub}>{k}</Text><Text style={s.txt}>{v}</Text></View>
                  ))}
                </View>
                {!!detail.notes && <Text style={[s.sub, { marginBottom: 8 }]}>備註：{detail.notes}</Text>}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <CandyButton small tone="sky" label="編輯" onPress={() => { const t = detail; setDetailId(null); openProductForm(t); }} />
                  <CandyButton small tone="yellow" label="心得" onPress={() => { setReviewTarget(detail); setLocalReview({ rating: detail.rating || 5, text: detail.review || '' }); }} />
                  <CandyButton small tone="melon" label="空瓶 +30EXP" onPress={() => { setProducts(v => v.map(x => (x.id === detail.id ? { ...x, status: 'finished' } : x))); setDetailId(null); }} />
                  <CandyButton small tone="pink" label="刪除" onPress={() => { setProducts(v => v.filter(x => x.id !== detail.id)); setDetailId(null); }} />
                </View>
              </>
            )}
          </SheetModal>

          {/* 彈窗 F：個人商品評分心得 */}
          <CenterModal visible={!!reviewTarget} onClose={() => setReviewTarget(null)} title="商品評分與心得">
            <View style={{ flexDirection: 'row', gap: 8, marginVertical: 14 }}>
              {[1, 2, 3, 4, 5].map(n => (
                <Pressable key={n} onPress={() => setLocalReview(r => ({ ...r, rating: n }))} style={[s.starSquircle, n <= localReview.rating && { backgroundColor: HEISEI.colors.yellow }]}>
                  <Text style={s.title}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={localReview.text} onChangeText={t => setLocalReview(r => ({ ...r, text: t }))} placeholder="寫下使用心得..." placeholderTextColor={HEISEI.colors.textMuted} style={s.input} />
            <CandyButton tone="melon" label="儲存心得" style={{ marginTop: 14 }} onPress={() => {
              if (reviewTarget) {
                setProducts(v => v.map(p => (p.id === reviewTarget.id ? { ...p, rating: localReview.rating, review: localReview.text } : p)));
                setReviewTarget(null);
              }
            }} />
          </CenterModal>

          {/* 彈窗 G：成就徽章（共用 OraclePaperModal） */}
          {selectedBadge && (
            <OraclePaperModal
              visible={!!selectedBadge}
              onClose={() => setSelectedBadge(null)}
              sub="NOVERDUE BADGE ORACLE"
              title={selectedBadge.isUnlocked ? '已解鎖' : '挑戰中'}
              tag={selectedBadge.isUnlocked ? 'UNLOCKED 達成成就' : `進度 ${Math.min(selectedBadge.value, selectedBadge.target)} / ${selectedBadge.target}`}
              tagTone={selectedBadge.isUnlocked ? 'green' : 'blue'}
            >
              <View style={{ alignItems: 'center', marginVertical: 10 }}>
                <TamagotchiDevice tone={selectedBadge.tone} animal={selectedBadge.animal} scale={1.45} dim={!selectedBadge.isUnlocked} />
              </View>
              <View style={s.poemBox}>
                <Text style={s.poemTitle}>{selectedBadge.name}</Text>
                <Text style={s.poemTxt}>達成條件：{selectedBadge.desc}</Text>
                <View style={[s.barTrack, { marginTop: 10 }]}>
                  <View style={[s.barFill, { width: `${selectedBadge.progress}%`, backgroundColor: selectedBadge.isUnlocked ? '#9ED670' : '#CBE0E6' }]} />
                </View>
              </View>
              <Pressable onPress={() => setSelectedBadge(null)} style={s.paperCloseBtn}>
                <Text style={s.paperCloseTxt}>{selectedBadge.isUnlocked ? '收下這份成就' : '繼續努力'}</Text>
              </Pressable>
            </OraclePaperModal>
          )}

          {/* 新手引導 */}
          <OnboardingModal
            visible={showOnboarding}
            onDone={() => {
              setShowOnboarding(false);
              setHasSeenOnboarding(true);
            }}
          />
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: HEISEI.colors.bg },
  topBar: { marginHorizontal: 18, marginTop: 8, marginBottom: 4, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  homeTitle: { fontSize: 24, fontWeight: '800', color: HEISEI.colors.text, letterSpacing: 1 },
  flatTabRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 18, flex: 1 },
  flatTabItem: { alignItems: 'center', paddingBottom: 4 },
  flatTabTxt: { fontSize: 16, fontWeight: '700', color: HEISEI.colors.textMuted },
  flatTabTxtActive: { fontSize: 22, fontWeight: '800', color: HEISEI.colors.text },
  flatTabIndicator: { marginTop: 4, width: 18, height: 3, borderRadius: 2, backgroundColor: HEISEI.colors.text },
  brand: { fontSize: 10, letterSpacing: 1.5, color: HEISEI.colors.textMuted, fontWeight: '800' },
  plusBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: HEISEI.colors.yellow, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 18, color: HEISEI.colors.text, fontWeight: '800' },
  title: { fontSize: 13, color: HEISEI.colors.text, fontWeight: '800' },
  txt: { fontSize: 12, color: HEISEI.colors.text, fontWeight: '700' },
  sub: { fontSize: 11, color: HEISEI.colors.textMuted, fontWeight: '600' },
  muted: { fontSize: 12, color: HEISEI.colors.textMuted, fontWeight: '600' },
  pillTxt: { fontSize: 10, color: HEISEI.colors.text, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  secTitle: { fontSize: 14, fontWeight: '800', color: HEISEI.colors.text },
  secLabel: { fontSize: 12, fontWeight: '800', color: HEISEI.colors.text, marginTop: 10, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statBox: { width: '48%', padding: 14 },
  badgeSlot: { width: '31%', minHeight: 112, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  num: { fontSize: 26, color: HEISEI.colors.text, fontWeight: '800', marginTop: 4 },
  box: { padding: 14, marginBottom: 12 },
  barTrack: { height: 10, backgroundColor: HEISEI.colors.cream, borderRadius: HEISEI.radius.pill, borderWidth: 1.5, borderColor: HEISEI.colors.border, overflow: 'hidden', marginTop: 7 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.melon, borderRadius: HEISEI.radius.pill },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11 },
  photoFrame: { width: 52, height: 52, borderRadius: 16, padding: 3, backgroundColor: HEISEI.colors.cream, borderWidth: 2, borderColor: HEISEI.colors.border, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%', borderRadius: 12 },
  center: { backgroundColor: HEISEI.colors.melon, alignItems: 'center', justifyContent: 'center' },
  statusPill: { borderRadius: HEISEI.radius.pill, backgroundColor: HEISEI.colors.cream, borderWidth: 1.5, borderColor: HEISEI.colors.border, paddingHorizontal: 9, paddingVertical: 3 },
  chipPill: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: HEISEI.radius.pill, backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border },
  chipPillActive: { backgroundColor: HEISEI.colors.ink, borderColor: HEISEI.colors.ink },
  chipTxt: { fontSize: 12, fontWeight: '800', color: HEISEI.colors.text },
  chipTxtActive: { color: HEISEI.colors.cream },
  addCatPill: { backgroundColor: HEISEI.colors.yellow, borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: HEISEI.colors.border, paddingVertical: 4, paddingHorizontal: 11, ...HEISEI.shadow },
  catFill: { paddingVertical: 8, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  prodCard: { width: '48.2%', backgroundColor: 'rgba(255, 253, 247, 0.88)', borderRadius: 18, borderWidth: 2, borderColor: HEISEI.colors.border, padding: 8, ...HEISEI.shadow },
  prodImgBox: { width: '100%', height: 112, borderRadius: 13, backgroundColor: '#F1F8FA', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 8 },
  prodInitialBox: { width: 48, height: 48, borderRadius: 15, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  favCircle: { position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255, 253, 247, 0.94)', alignItems: 'center', justifyContent: 'center' },
  reviewStrip: { backgroundColor: 'rgba(248, 234, 150, 0.65)', borderWidth: 2, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.lg, paddingVertical: 9, paddingHorizontal: 14, marginTop: -4 },
  postCard: { padding: 15, marginBottom: 12 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: HEISEI.colors.pink, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  personaBadge: { backgroundColor: HEISEI.colors.yellow, borderRadius: HEISEI.radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  prodTagBox: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255, 253, 247, 0.85)', borderRadius: 12, borderWidth: 1.5, borderColor: HEISEI.colors.border, paddingVertical: 6, paddingHorizontal: 10, marginTop: 10 },
  catMiniBadge: { backgroundColor: HEISEI.colors.lilac, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  reviewTagPill: { backgroundColor: 'rgba(174, 225, 244, 0.55)', borderRadius: HEISEI.radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  bodyTxt: { fontSize: 13, lineHeight: 20, fontWeight: '600', color: HEISEI.colors.ink, marginTop: 10 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: HEISEI.colors.cream, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  selectProdChip: { backgroundColor: '#F1F8FA', borderWidth: 2, borderColor: '#D6E9EE', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, marginRight: 8, maxWidth: 165 },
  aiRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1.5, borderColor: 'rgba(255, 253, 247, 0.8)' },
  input: { backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.lg, padding: 12, color: HEISEI.colors.text, fontSize: 13, fontWeight: '700' },
  chip: { borderRadius: HEISEI.radius.pill, backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border, paddingVertical: 6, paddingHorizontal: 12, marginRight: 6 },
  chipOn: { backgroundColor: HEISEI.colors.melon },
  specItem: { width: '48%', backgroundColor: HEISEI.colors.glass, borderRadius: HEISEI.radius.lg, borderWidth: 2, borderColor: HEISEI.colors.border, padding: 10 },
  starSquircle: { width: 42, height: 42, borderRadius: 14, backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  navDockOuter: { marginHorizontal: 18, marginBottom: 10, height: 62 },
  navDockInner: { backgroundColor: HEISEI.colors.dock, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10 },
  navItem: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  navItemActive: { backgroundColor: 'rgba(255, 253, 247, 0.88)', transform: [{ translateY: -2 }] },
  photoDrop: { width: 105, height: 124, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#B5D5DE', backgroundColor: '#F4FAFB', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  btnCancel: { flex: 1, paddingVertical: 12, borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: '#CBDCE2', backgroundColor: HEISEI.colors.cream, alignItems: 'center' },
  btnConfirm: { flex: 1, paddingVertical: 12, borderRadius: HEISEI.radius.pill, backgroundColor: HEISEI.colors.ink, alignItems: 'center' },
  poemBox: { backgroundColor: '#FFF7EB', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, marginTop: 8, marginBottom: 16, borderWidth: 1.5, borderColor: '#FBE0BD' },
  poemTitle: { fontSize: 15, fontWeight: '800', color: '#4B5B63', textAlign: 'center', marginBottom: 4 },
  poemTxt: { fontSize: 12, textAlign: 'center', lineHeight: 19, color: '#5D8D9C', fontWeight: '600' },
  paperCloseBtn: { width: '100%', paddingVertical: 12, borderRadius: 18, borderWidth: 2, borderColor: '#FFF', backgroundColor: '#F6AE72', alignItems: 'center', ...HEISEI.shadow },
  paperCloseTxt: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  editCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 253, 247, 0.85)',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: HEISEI.colors.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 8
  },
  delCatBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(246, 180, 200, 0.45)',
    alignItems: 'center',
    justifyContent: 'center'
  }
});