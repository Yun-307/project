import React, { useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getDaysLeft, HEISEI, Product } from '../theme';
import { PastelCard, PixelBox, SearchPill } from '../components/HeiseiUI';

type AppProduct = Product & { useCount?: number };

const CAT_BAR_COLORS = [
  HEISEI.colors.pink,
  HEISEI.colors.melon,
  HEISEI.colors.yellow,
  HEISEI.colors.lilac,
  HEISEI.colors.sky,
  '#F5B994',
  '#B7C9D3',
];

const isInCategory = (p: AppProduct, cat: string) =>
  cat === '全部' || p.category === cat || (Array.isArray(p.collections) && p.collections.includes(cat));

type Props = {
  subProd: 'all' | 'using' | 'finished' | 'liked';
  products: AppProduct[];
  categories: string[];
  activeCat: string;
  setActiveCat: React.Dispatch<React.SetStateAction<string>>;
  onToggleLike: (id: string, currentlyLiked?: boolean) => void;
  onOpenProductDetail: (id: string, returnTo?: 'manage' | 'catEdit') => void;
  onUpdateProducts: (updater: (prev: AppProduct[]) => AppProduct[]) => void;
  onAddCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (catName: string) => void;
  showManagePage: boolean;
  setShowManagePage: React.Dispatch<React.SetStateAction<boolean>>;
  showCatEditPage: boolean;
  setShowCatEditPage: React.Dispatch<React.SetStateAction<boolean>>;
  showToast: (msg: string) => void;
};

export const ProductsScreen: React.FC<Props> = ({
  subProd,
  products,
  categories,
  activeCat,
  setActiveCat,
  onToggleLike,
  onOpenProductDetail,
  onUpdateProducts,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  showManagePage,
  setShowManagePage,
  showCatEditPage,
  setShowCatEditPage,
  showToast,
}) => {
  const [search, setSearch] = useState('');

  // 管理頁狀態
  const [manageSelectMode, setManageSelectMode] = useState(false);
  const [selectedManageIds, setSelectedManageIds] = useState<string[]>([]);
  const [showMoveCatModal, setShowMoveCatModal] = useState(false);

  // 分類編輯頁狀態
  const [catEditDetailName, setCatEditDetailName] = useState<string | null>(null);
  const [catEditSelectMode, setCatEditSelectMode] = useState(false);
  const [selectedCatEditIds, setSelectedCatEditIds] = useState<string[]>([]);
  const [catModalMode, setCatModalMode] = useState<'none' | 'add' | 'rename'>('none');
  const [catInputText, setCatInputText] = useState('');
  const [renamingCatName, setRenamingCatName] = useState<string | null>(null);

  const manageProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [products]);

  const catEditDetailProducts = useMemo(() => {
    if (!catEditDetailName) return [];
    return manageProducts.filter((p) => isInCategory(p, catEditDetailName));
  }, [manageProducts, catEditDetailName]);

  const visibleProducts = products.filter((p) =>
    (subProd === 'all' || (subProd === 'liked' ? Boolean(p.liked) : p.status === subProd)) &&
    (activeCat === '全部' || p.category === activeCat) &&
      (!search || `${p.brand}${p.name}${p.category}`.toLowerCase().includes(search.toLowerCase()))
  );

  const closeManagePage = () => {
    setShowManagePage(false);
    setManageSelectMode(false);
    setSelectedManageIds([]);
    setShowMoveCatModal(false);
  };

  const openCatEditPage = () => {
    setCatEditDetailName(null);
    setCatEditSelectMode(false);
    setSelectedCatEditIds([]);
    setShowCatEditPage(true);
  };

  const closeCatEditPage = () => {
    setShowCatEditPage(false);
    setCatEditDetailName(null);
    setCatEditSelectMode(false);
    setSelectedCatEditIds([]);
    setCatModalMode('none');
  };

  const toggleManageSelect = (id: string) => {
    setSelectedManageIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCatEditSelect = (id: string) => {
    setSelectedCatEditIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBatchDiscard = () => {
    if (!selectedManageIds.length) return;
    Alert.alert(
      '標記已丟棄（已空瓶）',
      `確定要將已選取的 ${selectedManageIds.length} 件商品標記為已空瓶嗎？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '確定標記',
          onPress: () => {
            const count = selectedManageIds.length;
            onUpdateProducts((prev) =>
              prev.map((p) =>
                selectedManageIds.includes(p.id) ? { ...p, status: 'finished' as const } : p
              )
            );
            setSelectedManageIds([]);
            setManageSelectMode(false);
            showToast(`已將 ${count} 件商品標記為已空瓶`);
          },
        },
      ]
    );
  };

  const handleBatchMoveToCategory = (targetCat: string) => {
    if (!selectedManageIds.length) return;
    const count = selectedManageIds.length;
    onUpdateProducts((prev) =>
      prev.map((p) => {
        if (!selectedManageIds.includes(p.id)) return p;
        const curCols = Array.isArray(p.collections) ? p.collections : [];
        if (curCols.includes(targetCat)) return p;
        return { ...p, collections: [...curCols, targetCat] };
      })
    );
    setShowMoveCatModal(false);
    setSelectedManageIds([]);
    setManageSelectMode(false);
    showToast(`已將 ${count} 件商品加入「${targetCat}」分類`);
  };

  const handleAddCategoryInPage = () => {
    const t = catInputText.trim();
    if (!t) return;
    if (categories.includes(t)) {
      Alert.alert('分類已存在', `「${t}」已經在分類清單中囉！`);
      return;
    }
    onAddCategory(t);
    setCatInputText('');
    setCatModalMode('none');
    showToast(`已新增分類「${t}」`);
  };

  const handleRenameCategoryInPage = () => {
    const oldName = renamingCatName;
    const newName = catInputText.trim();
    if (!oldName || !newName) return;
    if (oldName === newName) {
      setCatModalMode('none');
      return;
    }
    if (categories.includes(newName)) {
      Alert.alert('名稱重複', `「${newName}」已經存在，請換一個名稱！`);
      return;
    }
    onRenameCategory(oldName, newName);
    if (catEditDetailName === oldName) setCatEditDetailName(newName);
    setRenamingCatName(null);
    setCatInputText('');
    setCatModalMode('none');
    showToast(`已將「${oldName}」更名為「${newName}」`);
  };

  const confirmDeleteCategory = (catName: string) => {
    Alert.alert(
      '刪除分類',
      `確定要刪除「${catName}」嗎？分類內的商品會保留在「全部」中，不會被刪除。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '刪除',
          style: 'destructive',
          onPress: () => {
            onDeleteCategory(catName);
            if (catEditDetailName === catName) setCatEditDetailName(null);
            showToast(`已刪除分類「${catName}」`);
          },
        },
      ]
    );
  };

  const handleBatchRemoveFromCat = () => {
    if (!catEditDetailName || !selectedCatEditIds.length) return;
    const count = selectedCatEditIds.length;
    onUpdateProducts((prev) =>
      prev.map((p) => {
        if (!selectedCatEditIds.includes(p.id)) return p;
        return {
          ...p,
          collections: Array.isArray(p.collections)
            ? p.collections.filter((c) => c !== catEditDetailName)
            : p.collections,
          category: p.category === catEditDetailName ? '未分類' : p.category,
        };
      })
    );
    setSelectedCatEditIds([]);
    setCatEditSelectMode(false);
    showToast(`已從「${catEditDetailName}」移出 ${count} 件商品`);
  };

  const handleCatDetailBatchDiscard = () => {
    if (!selectedCatEditIds.length) return;
    const count = selectedCatEditIds.length;
    Alert.alert(
      '標記已丟棄（已空瓶）',
      `確定要將已選取的 ${count} 件商品標記為已空瓶嗎？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '確定標記',
          onPress: () => {
            onUpdateProducts((prev) =>
              prev.map((p) =>
                selectedCatEditIds.includes(p.id) ? { ...p, status: 'finished' as const } : p
              )
            );
            setSelectedCatEditIds([]);
            setCatEditSelectMode(false);
            showToast(`已將 ${count} 件商品標記為已空瓶`);
          },
        },
      ]
    );
  };

  return (
    <>
      <SearchPill value={search} onChangeText={setSearch} placeholder="搜尋商品或分類..." />

      <View style={s.secRow}>
        <Text style={s.secTitle}>✦ 我的分類</Text>
        <Pressable
          onPress={openCatEditPage}
          style={({ pressed }) => [s.addCatPill, pressed && { opacity: 0.65 }]}
        >
          <Text style={s.pillTxt}>查看全部</Text>
        </Pressable>
      </View>

      <View style={s.catPreviewGrid}>
        {categories.slice(0, 4).map((cat, idx) => {
          const isSelected = activeCat === cat;
          const coverPhoto = products.find((p) => isInCategory(p, cat) && !!p.photo)?.photo;
          return (
            <Pressable
              key={cat}
              onPress={() => setActiveCat((prev) => (prev === cat ? '全部' : cat))}
              style={({ pressed }) => [
                { width: '48.2%' },
                isSelected && { transform: [{ translateY: -2 }] },
                pressed && { transform: [{ scale: 0.96 }], opacity: 0.88 },
              ]}
            >
              <PixelBox
                innerStyle={[
                  s.catPreviewCard,
                  {
                    backgroundColor: isSelected ? HEISEI.colors.ink : '#FFFFFF',
                    borderColor: isSelected ? HEISEI.colors.ink : HEISEI.colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    s.catMiniThumb,
                    { backgroundColor: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length] },
                  ]}
                >
                  {coverPhoto ? (
                    <Image source={{ uri: coverPhoto }} style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <Text style={{ fontSize: 12, fontWeight: '700', color: 'rgba(60,50,40,0.55)' }}>
                      {cat.slice(0, 2)}
                    </Text>
                  )}
                </View>
                <Text
                  style={[s.title, { flex: 1 }, isSelected && { color: '#FFFFFF' }]}
                  numberOfLines={1}
                >
                  {cat}
                </Text>
              </PixelBox>
            </Pressable>
          );
        })}
      </View>

      <View style={s.secRow}>
        <Text style={s.secTitle}>✦ {activeCat === '全部' ? '全部單品' : activeCat}</Text>
        <Pressable
          onPress={() => setShowManagePage(true)}
          style={({ pressed }) => [s.addCatPill, pressed && { opacity: 0.65 }]}
        >
          <Text style={s.pillTxt}>管理</Text>
        </Pressable>
      </View>

      {visibleProducts.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
          {visibleProducts.map((p) => {
            const isFinished = p.status === 'finished';
            const isSoon = !isFinished && getDaysLeft(p.expiry) <= 30;
            return (
              <Pressable key={p.id} onPress={() => onOpenProductDetail(p.id)} style={s.prodCard}>
                <View style={s.prodImgBox}>
                  {p.photo ? (
                    <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <View
                      style={[
                        s.prodInitialBox,
                        { backgroundColor: p.tone === '冷色調' ? HEISEI.colors.lilac : HEISEI.colors.melon },
                      ]}
                    >
                      <Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                    </View>
                  )}
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      onToggleLike(p.id, p.liked);
                    }}
                    style={s.favCircle}
                  >
                    <Ionicons
                      name={p.liked ? 'heart' : 'heart-outline'}
                      size={14}
                      color={p.liked ? HEISEI.colors.danger : HEISEI.colors.text}
                    />
                  </Pressable>
                </View>
                <Text style={s.sub} numberOfLines={1}>{p.brand} / {p.category}</Text>
                <Text style={[s.title, { marginVertical: 3 }]} numberOfLines={1}>{p.name}</Text>
                <View style={s.row}>
                  <Text style={s.txt}>{p.zone}</Text>
                  <View
                    style={[
                      s.statusPill,
                      isFinished && { backgroundColor: HEISEI.colors.yellow },
                      isSoon && { backgroundColor: HEISEI.colors.pink },
                    ]}
                  >
                    <Text style={s.pillTxt}>{isFinished ? '已空瓶' : p.expiry || '使用中'}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <PastelCard style={s.box}>
          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 14 }]}>
            尚無符合條件的商品，點擊右上角 + 新增單品
          </Text>
        </PastelCard>
      )}

      {/* 獨立管理新頁面 Modal */}
      <Modal visible={showManagePage} animationType="slide" onRequestClose={closeManagePage}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top', 'bottom']}>
          <View style={s.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable onPress={closeManagePage} style={{ paddingVertical: 8, paddingRight: 14 }}>
                <Text style={s.backTxt}>← 返回</Text>
              </Pressable>
              <Text style={s.headerTitle}>
                {manageSelectMode ? `已選 ${selectedManageIds.length} 件` : `全部商品（${manageProducts.length}）`}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                if (manageSelectMode) {
                  setManageSelectMode(false);
                  setSelectedManageIds([]);
                } else {
                  setManageSelectMode(true);
                }
              }}
              style={[s.headerActionBtn, manageSelectMode && { backgroundColor: HEISEI.colors.ink }]}
            >
              <Text style={[s.headerActionTxt, manageSelectMode && { color: '#FFFFFF' }]}>
                {manageSelectMode ? '取消' : '選取'}
              </Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: manageSelectMode ? 88 : 16 }}>
            {manageProducts.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {manageProducts.map((p) => {
                  const isFinished = p.status === 'finished';
                  const isSelected = selectedManageIds.includes(p.id);
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        if (manageSelectMode) {
                          toggleManageSelect(p.id);
                        } else {
                          setShowManagePage(false);
                          onOpenProductDetail(p.id, 'manage');
                        }
                      }}
                      style={({ pressed }) => [{ width: '33.333%' }, pressed && { opacity: 0.75 }]}
                    >
                      <View style={s.gridCell}>
                        {p.photo ? (
                          <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                        ) : (
                          <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.text }}>
                            {p.brand.slice(0, 2).toUpperCase() || 'HR'}
                          </Text>
                        )}
                        {isFinished && (
                          <View style={s.gridEmptyBadge}>
                            <Text style={{ fontSize: 10, fontWeight: '700', color: HEISEI.colors.text }}>空瓶</Text>
                          </View>
                        )}
                        {manageSelectMode && (
                          <>
                            {isSelected && <View style={s.gridOverlay} />}
                            <View
                              style={[
                                s.gridCheck,
                                isSelected && { backgroundColor: HEISEI.colors.ink, borderColor: '#FFFFFF' },
                              ]}
                            >
                              {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                            </View>
                          </>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Text style={s.emptyCenterTxt}>目前沒有商品</Text>
            )}
          </ScrollView>

          {manageSelectMode && (
            <View style={s.bottomBar}>
              <Pressable
                onPress={handleBatchDiscard}
                disabled={!selectedManageIds.length}
                style={[
                  s.bottomBtn,
                  { backgroundColor: HEISEI.colors.yellow },
                  !selectedManageIds.length && { opacity: 0.45 },
                ]}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: HEISEI.colors.text }}>
                  已丟棄（{selectedManageIds.length}）
                </Text>
              </Pressable>
              <Pressable
                onPress={() => selectedManageIds.length && setShowMoveCatModal(true)}
                disabled={!selectedManageIds.length}
                style={[
                  s.bottomBtn,
                  { backgroundColor: HEISEI.colors.ink },
                  !selectedManageIds.length && { opacity: 0.45 },
                ]}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
                  移到分類（{selectedManageIds.length}）
                </Text>
              </Pressable>
            </View>
          )}

          <Modal visible={showMoveCatModal} transparent animationType="fade" onRequestClose={() => setShowMoveCatModal(false)}>
            <Pressable onPress={() => setShowMoveCatModal(false)} style={s.modalMask}>
              <Pressable onPress={(e) => e.stopPropagation?.()} style={s.dialogCard}>
                <Text style={[s.headerTitle, { marginBottom: 4 }]}>加入至分類標籤</Text>
                <Text style={[s.sub, { marginBottom: 14 }]}>
                  已選 {selectedManageIds.length} 件商品（保留原本主分類）
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                  {categories.map((cat) => (
                    <Pressable key={cat} onPress={() => handleBatchMoveToCategory(cat)} style={s.moveCatChip}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: HEISEI.colors.text }}>{cat}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable onPress={() => setShowMoveCatModal(false)} style={s.btnCancelFull}>
                  <Text style={s.title}>取消</Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </Modal>
        </SafeAreaView>
      </Modal>

      {/* 獨立「分類編輯」頁面 Modal */}
      <Modal
        visible={showCatEditPage}
        animationType="slide"
        onRequestClose={() => {
          if (catEditDetailName) {
            setCatEditDetailName(null);
            setCatEditSelectMode(false);
            setSelectedCatEditIds([]);
          } else {
            closeCatEditPage();
          }
        }}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top', 'bottom']}>
          <View style={s.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Pressable
                onPress={() => {
                  if (catEditDetailName) {
                    setCatEditDetailName(null);
                    setCatEditSelectMode(false);
                    setSelectedCatEditIds([]);
                  } else {
                    closeCatEditPage();
                  }
                }}
                style={{ paddingVertical: 8, paddingRight: 14 }}
              >
                <Text style={s.backTxt}>← 返回</Text>
              </Pressable>
              <Text style={s.headerTitle} numberOfLines={1}>
                {catEditDetailName
                  ? catEditSelectMode
                    ? `已選 ${selectedCatEditIds.length} 件`
                    : `${catEditDetailName}（${catEditDetailProducts.length}）`
                  : `我的分類（${categories.length}）`}
              </Text>
            </View>

            {catEditDetailName ? (
              <Pressable
                onPress={() => {
                  if (catEditSelectMode) {
                    setCatEditSelectMode(false);
                    setSelectedCatEditIds([]);
                  } else {
                    setCatEditSelectMode(true);
                  }
                }}
                style={[s.headerActionBtn, catEditSelectMode && { backgroundColor: HEISEI.colors.ink }]}
              >
                <Text style={[s.headerActionTxt, catEditSelectMode && { color: '#FFFFFF' }]}>
                  {catEditSelectMode ? '取消' : '選取'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => {
                  setCatInputText('');
                  setRenamingCatName(null);
                  setCatModalMode('add');
                }}
                style={[s.headerActionBtn, { backgroundColor: HEISEI.colors.ink }]}
              >
                <Text style={[s.headerActionTxt, { color: '#FFFFFF' }]}>+ 新增</Text>
              </Pressable>
            )}
          </View>

          {!catEditDetailName ? (
            <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 28 }}>
              {categories.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>
                  {categories.map((cat, idx) => {
                    const itemsInCat = manageProducts.filter((p) => isInCategory(p, cat));
                    const coverPhoto = itemsInCat.find((p) => !!p.photo)?.photo;
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => {
                          setCatEditDetailName(cat);
                          setCatEditSelectMode(false);
                          setSelectedCatEditIds([]);
                        }}
                        style={({ pressed }) => [
                          { width: '48.2%' },
                          pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
                        ]}
                      >
                        <View
                          style={[
                            s.albumCover,
                            { backgroundColor: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length] },
                          ]}
                        >
                          {coverPhoto ? (
                            <Image source={{ uri: coverPhoto }} style={{ width: '100%', height: '100%' }} />
                          ) : (
                            <Text style={{ fontSize: 22, fontWeight: '700', color: 'rgba(60,50,40,0.45)' }}>
                              {cat.slice(0, 2)}
                            </Text>
                          )}
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation?.();
                              Alert.alert(`編輯「${cat}」`, '請選擇要執行的操作', [
                                {
                                  text: '重新命名',
                                  onPress: () => {
                                    setRenamingCatName(cat);
                                    setCatInputText(cat);
                                    setCatModalMode('rename');
                                  },
                                },
                                { text: '刪除分類', style: 'destructive', onPress: () => confirmDeleteCategory(cat) },
                                { text: '取消', style: 'cancel' },
                              ]);
                            }}
                            hitSlop={6}
                            style={s.albumMoreBtn}
                          >
                            <Ionicons name="ellipsis-horizontal" size={16} color={HEISEI.colors.text} />
                          </Pressable>
                        </View>
                        <View style={s.albumMeta}>
                          <Text style={[s.title, { flex: 1 }]} numberOfLines={1}>{cat}</Text>
                          <Text style={s.sub}>{itemsInCat.length}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Text style={s.emptyCenterTxt}>目前沒有分類，點擊右上角「+ 新增」建立第一個分類吧！</Text>
              )}
            </ScrollView>
          ) : (
            <>
              <ScrollView contentContainerStyle={{ paddingBottom: catEditSelectMode ? 88 : 16 }}>
                {catEditDetailProducts.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {catEditDetailProducts.map((p) => {
                      const isFinished = p.status === 'finished';
                      const isSelected = selectedCatEditIds.includes(p.id);
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => {
                            if (catEditSelectMode) {
                              toggleCatEditSelect(p.id);
                            } else {
                              setShowCatEditPage(false);
                              onOpenProductDetail(p.id, 'catEdit');
                            }
                          }}
                          style={({ pressed }) => [{ width: '33.333%' }, pressed && { opacity: 0.75 }]}
                        >
                          <View style={s.gridCell}>
                            {p.photo ? (
                              <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                            ) : (
                              <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.text }}>
                                {p.brand.slice(0, 2).toUpperCase() || 'HR'}
                              </Text>
                            )}
                            {isFinished && (
                              <View style={s.gridEmptyBadge}>
                                <Text style={{ fontSize: 10, fontWeight: '700', color: HEISEI.colors.text }}>空瓶</Text>
                              </View>
                            )}
                            {catEditSelectMode && (
                              <>
                                {isSelected && <View style={s.gridOverlay} />}
                                <View
                                  style={[
                                    s.gridCheck,
                                    isSelected && { backgroundColor: HEISEI.colors.ink, borderColor: '#FFFFFF' },
                                  ]}
                                >
                                  {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                                </View>
                              </>
                            )}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={s.emptyCenterTxt}>「{catEditDetailName}」目前還沒有收藏的商品</Text>
                )}
              </ScrollView>

              {catEditSelectMode && (
                <View style={s.bottomBar}>
                  <Pressable
                    onPress={handleCatDetailBatchDiscard}
                    disabled={!selectedCatEditIds.length}
                    style={[
                      s.bottomBtn,
                      { backgroundColor: HEISEI.colors.yellow },
                      !selectedCatEditIds.length && { opacity: 0.45 },
                    ]}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: HEISEI.colors.text }}>
                      已丟棄（{selectedCatEditIds.length}）
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleBatchRemoveFromCat}
                    disabled={!selectedCatEditIds.length}
                    style={[
                      s.bottomBtn,
                      { backgroundColor: HEISEI.colors.ink },
                      !selectedCatEditIds.length && { opacity: 0.45 },
                    ]}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
                      移出此分類（{selectedCatEditIds.length}）
                    </Text>
                  </Pressable>
                </View>
              )}
            </>
          )}

          <Modal visible={catModalMode !== 'none'} transparent animationType="fade" onRequestClose={() => setCatModalMode('none')}>
            <Pressable onPress={() => setCatModalMode('none')} style={s.modalMask}>
              <Pressable onPress={(e) => e.stopPropagation?.()} style={s.dialogCard}>
                <Text style={[s.headerTitle, { marginBottom: 12 }]}>
                  {catModalMode === 'rename' ? `重新命名「${renamingCatName}」` : '新增商品分類'}
                </Text>
                <TextInput
                  value={catInputText}
                  onChangeText={setCatInputText}
                  placeholder="輸入分類名稱（例如：香氛、防曬）"
                  placeholderTextColor={HEISEI.colors.textMuted}
                  autoFocus
                  style={[s.input, { marginBottom: 16 }]}
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable onPress={() => setCatModalMode('none')} style={s.btnCancel}>
                    <Text style={s.title}>取消</Text>
                  </Pressable>
                  <Pressable
                    onPress={catModalMode === 'rename' ? handleRenameCategoryInPage : handleAddCategoryInPage}
                    style={s.btnConfirm}
                  >
                    <Text style={[s.title, { color: '#FFFFFF' }]}>
                      {catModalMode === 'rename' ? '確認更名' : '確認新增'}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </Modal>
        </SafeAreaView>
      </Modal>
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
  box: { padding: 18, marginBottom: 14 },
  statusPill: { borderRadius: 10, backgroundColor: '#F3ECE0', paddingHorizontal: 10, paddingVertical: 4 },
  addCatPill: { backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 12, ...HEISEI.shadow },
  catPreviewGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 16 },
  catPreviewCard: { paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  catMiniThumb: { width: 38, height: 38, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  prodCard: { width: '48.2%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 10, ...HEISEI.shadow },
  prodImgBox: { width: '100%', height: 164, borderRadius: 12, backgroundColor: '#F3ECE0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 10 },
  prodInitialBox: { width: 52, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAE1D3' },
  favCircle: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255, 255, 255, 0.92)', alignItems: 'center', justifyContent: 'center' },
  modalHeader: { height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#EDE5D8' },
  backTxt: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text },
  headerTitle: { fontSize: 17, fontWeight: '700', color: HEISEI.colors.text },
  headerActionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: '#F3ECE0' },
  headerActionTxt: { fontSize: 13, fontWeight: '600', color: HEISEI.colors.text },
  gridCell: { width: '100%', aspectRatio: 0.78, borderRadius: 0, overflow: 'hidden', backgroundColor: '#F3ECE0', alignItems: 'center', justifyContent: 'center' },
  gridEmptyBadge: { position: 'absolute', top: 4, left: 4, backgroundColor: HEISEI.colors.yellow, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  gridOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(45, 45, 45, 0.25)' },
  gridCheck: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1.5, borderColor: '#B8AA99', alignItems: 'center', justifyContent: 'center' },
  emptyCenterTxt: { textAlign: 'center', color: HEISEI.colors.textMuted, marginTop: 60 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderColor: '#EDE5D8' },
  bottomBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  modalMask: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', paddingHorizontal: 24 },
  dialogCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18 },
  moveCatChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, backgroundColor: '#F3ECE0' },
  btnCancelFull: { paddingVertical: 12, borderRadius: 12, backgroundColor: '#EFE8DC', alignItems: 'center' },
  albumCover: { width: '100%', aspectRatio: 1, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  albumMoreBtn: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  albumMeta: { marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  input: { backgroundColor: '#F5EFE6', borderRadius: 12, padding: 14, color: HEISEI.colors.text, fontSize: 15, fontWeight: '400' },
  btnCancel: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#EFE8DC', alignItems: 'center' },
  btnConfirm: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: HEISEI.colors.ink, alignItems: 'center' },
});