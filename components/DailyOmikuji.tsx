import React, { useEffect, useRef, useState } from 'react';

import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop
} from 'react-native-svg';

import { HEISEI, Product, TempKey } from '../theme';
import { OraclePaperModal } from './HeiseiUI';

// ==============================
// 1. 場合設定
// ==============================

type OccasionKey = 'work' | 'date' | 'hangout' | 'chill' | 'daily';

const OCCASIONS: {
  val: OccasionKey;
  label: string;
}[] = [
  { val: 'work', label: '上班通勤' },
  { val: 'date', label: '浪漫約會' },
  { val: 'hangout', label: '朋友出遊' },
  { val: 'chill', label: '慵懶宅家' },
  { val: 'daily', label: '日常' }
];

// ==============================
// 1-2. 各場合專屬「氛圍」子選項
// ==============================
type VibeKey =
  | 'serious' | 'relaxed'
  | 'sweet' | 'elegant'
  | 'active' | 'calm'
  | 'cozy' | 'refresh'
  | 'wander' | 'unplanned';

const OCCASION_VIBES: Record<OccasionKey, { val: VibeKey; label: string }[]> = {
  work: [
    { val: 'serious', label: '嚴肅・效率' },
    { val: 'relaxed', label: '平淡・愜意' }
  ],
  date: [
    { val: 'sweet', label: '心動・甜美' },
    { val: 'elegant', label: '成熟・質感' }
  ],
  hangout: [
    { val: 'active', label: '活潑・亮眼' },
    { val: 'calm', label: '輕鬆・隨興' }
  ],
  chill: [
    { val: 'cozy', label: '窩家・療癒' },
    { val: 'refresh', label: '出門・透氣' }
  ],
  daily: [
    { val: 'wander', label: '隨興・漫遊' },
    { val: 'unplanned', label: '放空・到處晃' }
  ]
};

// 對應不同氛圍的籤詩庫（每個氛圍有多句可隨機抽，不再綁死大吉/中吉/吉）
const VIBE_POEMS: Record<VibeKey, string[]> = {
  serious: [
    '專注而俐落的節奏，簡約乾淨的色調能襯托你的專業氣場，今天的重要任務都會順利推進。',
    '條理分明的一天，沉穩的視覺重心會讓你在對話與決策中更顯從容與說服力。'
  ],
  relaxed: [
    '平淡而愜意的日常，不費力的柔和配色能帶來剛剛好的鬆弛感，順著自己的步調走就很棒。',
    '像溫熱奶茶一樣舒服的工作日，細節裡的小質感會悄悄替今天加分。'
  ],
  sweet: [
    '微風與微笑都剛剛好，帶點溫柔粉彩的層次，能自然展現你明亮又親近的魅力。',
    '輕鬆自在的氛圍最動人，柔和的色系會讓今天的互動多一分溫馨與默契。'
  ],
  elegant: [
    '低調而不失焦點的質感搭配，細膩的灰調與大地色能為你營造從容優雅的氛圍。',
    '不需要過多裝飾，恰到好處的色彩比例就是今天最耐看的亮點。'
  ],
  active: [
    '充滿活力的一天！明亮有精神的配色組合非常上相，適合去探索新地點、拍下好照片。',
    '輕快的步調搭配一點點跳色點綴，今天的你走在哪裡都自帶好心情。'
  ],
  calm: [
    '隨興自在的出遊日，舒服耐看的中性色系讓你可以毫無壓力地享受當下風景。',
    '不趕行程的悠閒感，簡單清爽的色調反而最能凸顯自然的好狀態。'
  ],
  cozy: [
    '給自己一個慢下來的理由，柔軟不刺眼的暖灰調，陪你度過安靜又充電的居家時光。',
    '像剛曬完太陽的棉被一樣療癒，今天不需要取悅誰，舒服自在就是最好的造型。'
  ],
  refresh: [
    '偶爾下樓散步、買杯咖啡也不錯，輕盈透氣的清爽色系能瞬間轉換心情。',
    '簡單的出門透氣，恰到好處的整潔感會讓你對接下來的一週充滿靈感。'
  ],
  wander: [
    '沒有預設目的地的散步最容易遇到小驚喜，穿得輕鬆自在，順著直覺轉進一條沒走過的巷子吧。',
    '想到就出門走走，簡單乾淨的日常色系能讓你保持好心情，享受不被行程追著跑的自由感。'
  ],
  unplanned: [
    '今天一整天都屬於你自己！舒服耐看的配色很適合在外面慢慢晃，累了就找間喜歡的咖啡廳坐下來。',
    '沒有目標也是一種很棒的計畫，輕盈零壓力的搭配會讓你走得更久、看得更多。'
  ]
};

// ==============================
// 2. 溫度設定
// ==============================

const TEMPS: {
  val: TempKey;
  label: string;
  preferTone: '暖色調' | '冷色調';
}[] = [
  { val: 'cold', label: '15度以下', preferTone: '暖色調' },
  { val: 'cool', label: '16 - 22度', preferTone: '暖色調' },
  { val: 'warm', label: '23 - 28度', preferTone: '冷色調' },
  { val: 'hot', label: '29度以上', preferTone: '冷色調' }
];

// ==============================
// 3. 配色資料型別
// ==============================

type Outfit = {
  palette: {
    name: string;
    hex: string;
    role: string;
  }[];
  tip: string;
};

// ==============================
// 4. 分類色票池（暖色 / 冷色 / 中性百搭 / 配件點綴）
// ==============================

type Swatch = { name: string; hex: string };

const COLOR_POOLS = {
  // 暖色系（秋冬感、溫柔、氣色好）
  warm: [
    { name: '美拉德焦糖棕', hex: '#A67541' },
    { name: '暖駝色', hex: '#946F43' },
    { name: '可可棕', hex: '#765436' },
    { name: '磚土色', hex: '#A4643E' },
    { name: '芥末棕黃', hex: '#AB803B' },
    { name: '楓糖橘棕', hex: '#BD7954' },
    { name: '蜜糖棕', hex: '#C19663' },
    { name: '杏桃裸', hex: '#D39B73' },
    { name: '沙漠黃棕', hex: '#C3A876' },
    { name: '莓果酒紅', hex: '#934B59' },
    { name: '橄欖暖綠', hex: '#A4A074' }
  ] as Swatch[],

  // 冷色系（春夏感、清透、高級感）
  cool: [
    { name: '霧感灰藍', hex: '#8299AA' },
    { name: '冰川灰藍', hex: '#A9C8D6' },
    { name: '牛仔霧藍', hex: '#8DAFC2' },
    { name: '鼠尾草灰綠', hex: '#999D8E' },
    { name: '冰沙薄荷綠', hex: '#B8DCD0' },
    { name: '松石深綠', hex: '#41504A' },
    { name: '灰紫裸', hex: '#ABA0A6' },
    { name: '奶霜灰紫', hex: '#C3B8CE' },
    { name: '冷灰褐', hex: '#867870' },
    { name: '深鈦灰', hex: '#635C56' },
    { name: '蘇打薄荷藍', hex: '#8CCCE0' }
  ] as Swatch[],

  // 中性百搭色（內搭、下身平衡，幾乎跟誰都能搭）
  neutral: [
    { name: '燕麥暖奶白', hex: '#F5ECE2' },
    { name: '珍珠米白', hex: '#F5F0E7' },
    { name: '奶油亞麻白', hex: '#FAF4E8' },
    { name: '純淨雲朵白', hex: '#FFFFFF' },
    { name: '冷灰米', hex: '#CFC5BC' },
    { name: '霧灰卡其', hex: '#C3B5A8' },
    { name: '暖米色', hex: '#DECBB0' },
    { name: '燕麥卡其', hex: '#CBB18B' },
    { name: '淺灰褐', hex: '#B8AA9B' },
    { name: '煙灰棕', hex: '#B0A095' }
  ] as Swatch[],

  // 配件點綴色（包包、鞋款、圍巾、飾品小亮點）
  accent: [
    { name: '復古酒紅', hex: '#803F4B' },
    { name: '森林墨綠', hex: '#506C5B' },
    { name: '深咖棕', hex: '#4A3A31' },
    { name: '炭黑棕', hex: '#2E2B29' },
    { name: '奶油黃', hex: '#F2E2A9' },
    { name: '淡豆沙', hex: '#C99A9A' },
    { name: '冷灰紫棕', hex: '#736560' },
    { name: '淡藕紫', hex: '#D9C1C5' },
    { name: '淺木蜜桃駝', hex: '#DFBD99' },
    { name: '檸檬奶黃', hex: '#F3E7A5' }
  ] as Swatch[]
};

// 小工具：從陣列中隨機挑 1 個不重複的顏色
const pickRandom = (pool: Swatch[], excludeNames: string[] = []): Swatch => {
  const candidates = pool.filter(c => !excludeNames.includes(c.name));
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
};

// 根據場合與溫度，動態產生一組 3 色穿搭靈感
const generateRandomOutfit = (occ: OccasionKey, temp: TempKey): Outfit => {
  const preferTone = TEMPS.find(t => t.val === temp)?.preferTone || '暖色調';
  const isWarm = preferTone === '暖色調';

  // 1. 決定「主色調」池子：冷天優先暖色、熱天優先冷色
  const mainPool = isWarm ? COLOR_POOLS.warm : COLOR_POOLS.cool;
  const main = pickRandom(mainPool);

  // 2. 「內搭／下身平衡色」統一從中性百搭池挑，確保穿搭絕對不會太花或翻車
  const base = pickRandom(COLOR_POOLS.neutral, [main.name]);

  // 3. 「配件點綴色」從點綴池隨機挑（排除前兩色）
  const acc = pickRandom(COLOR_POOLS.accent, [main.name, base.name]);

  // 4. 根據場合加上對應的穿搭小語
  const occTipMap: Record<OccasionKey, string> = {
    work: `以「${main.name}」展現俐落專業感，搭配「${base.name}」平衡視覺，最後用「${acc.name}」點綴細節，通勤也能很有質感。`,
    date: `「${main.name}」與「${base.name}」的組合溫柔又有層次，加入一抹「${acc.name}」配件，讓約會氛圍剛剛好。`,
    hangout: `輕快有活力的出遊搭配！用「${main.name}」當作視覺重點，搭配「${base.name}」與「${acc.name}」，怎麼拍照都上相。`,
    chill: `主打零壓力的鬆弛感，以柔和的「${main.name}」與「${base.name}」為主，點綴「${acc.name}」，在家或樓下買咖啡都自在。`,
    daily: `沒有特別目的地的隨興穿搭，以「${main.name}」搭配「${base.name}」，點綴「${acc.name}」，出門走走或晃一整天都輕鬆自在。`
  };

  return {
    palette: [
      { ...main, role: '主色調' },
      { ...base, role: '內搭平衡' },
      { ...acc, role: '配件點綴' }
    ],
    tip: occTipMap[occ]
  };
};

// ==============================
// 5. 籤詩資料
// ==============================

const LUCKS = [
  {
    luck: '大吉',
    poem: '好運如同蘇打汽水裡的氣泡般湧現，今天的色彩搭配將為你帶來滿滿好人緣。'
  },
  {
    luck: '中吉',
    poem: '溫柔而輕快的步調，細節裡的粉彩質感會讓身邊的人忍不住多看你一眼。'
  },
  {
    luck: '吉',
    poem: '恰到好處的鬆弛感，順著今天的直覺出門，所有小事都會順利展開。'
  }
];

const STICK_NUMS = [
  '第壹番',
  '第柒番',
  '第拾參番',
  '第貳拾壹番'
];

// ==============================
// 6. 靈籤主元件
// ==============================

export const DailyOmikuji = ({
  cosmetics,
  onOpenProduct,
  onGoAdd
}: {
  cosmetics: Product[];
  onOpenProduct: (p: Product) => void;
  onGoAdd: () => void;
}) => {
  const [stage, setStage] = useState<'closed' | 'select' | 'shake' | 'paper'>('closed');
  const [occ, setOcc] = useState<OccasionKey | null>(null);
  const [vibe, setVibe] = useState<VibeKey | null>(null);
  const [temp, setTemp] = useState<TempKey | null>(null);

  const resetSelection = () => {
    setOcc(null);
    setVibe(null);
    setTemp(null);
  };

  const handleSelectOcc = (nextOcc: OccasionKey) => {
    setOcc(nextOcc);
    setVibe(null);
  };

  const [stickNum, setStickNum] = useState('第壹番');
  const [result, setResult] = useState<{
    luck: string;
    poem: string;
    contextTag: string;
    outfit: Outfit;
    makeup: Product[];
  } | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const lidAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const stickAnim = useRef(new Animated.Value(0)).current;

  const eggSize = 132;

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

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 0.94, useNativeDriver: true }),
      Animated.spring(lidAnim, { toValue: 1, friction: 5, tension: 45, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 1, duration: 280, useNativeDriver: true })
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
      Animated.spring(lidAnim, { toValue: 0, friction: 6, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 0, duration: 250, useNativeDriver: true })
    ]).start();
  };

  const handleDraw = () => {
    if (!occ || !vibe || !temp) return;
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
      const poemPool = VIBE_POEMS[vibe];
      const randomPoem = poemPool[Math.floor(Math.random() * poemPool.length)];

      const occLabel = OCCASIONS.find(o => o.val === occ)?.label;
      const vibeLabel = OCCASION_VIBES[occ].find(v => v.val === vibe)?.label;
      const tempLabel = TEMPS.find(t => t.val === temp)?.label;

      const picked = ['口紅', '腮紅', '粉底液', '眼影盤']
        .map(cat => pickBest(cat))
        .filter((x): x is Product => Boolean(x))
        .slice(0, 3);

      setResult({
        luck: luckObj.luck,
        poem: randomPoem,
        contextTag: `${occLabel}・${vibeLabel} / ${tempLabel}`,
        outfit: generateRandomOutfit(occ, temp),
        makeup: picked
      });
      setStage('paper');
    }, 1850);

    timersRef.current = [t1, t2];
  };

  const lidRotate = lidAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-14deg'] });
  const lidY = lidAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });
  const sparkTranslateY = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const boxRotate = shakeAnim.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const boxY = shakeAnim.interpolate({ inputRange: [-1, 0, 1], outputRange: [-10, 0, 2] });
  const canDraw = Boolean(occ && vibe && temp);
  
  return (
    <>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => {
          resetSelection();
          setStage('select');
        }}
        style={om.eggBtn}
      >
        <Animated.View
          style={[
            om.eggVisual,
            { width: eggSize, height: eggSize, transform: [{ scale: scaleAnim }] }
          ]}
        >
          <Svg width={eggSize} height={eggSize} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="omEggGradBottom" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFFBF5" />
                <Stop offset="100%" stopColor="#F3E6D3" />
              </LinearGradient>
              <LinearGradient id="omCloudGradBottom" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <Stop offset="100%" stopColor="#E4D2BA" stopOpacity="0.85" />
              </LinearGradient>
              <ClipPath id="omBottomEggClip">
                <Path d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z" />
              </ClipPath>
            </Defs>

            <Path
              d="M 102 10 C 154 9, 191 49, 190 101 C 189 152, 150 191, 99 190 C 48 189, 10 151, 11 98 C 12 47, 50 11, 102 10 Z"
              fill="#FFFDF8"
              stroke="#8B6F4E"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            <G>
              <Path
                d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z"
                fill="url(#omEggGradBottom)"
              />
              <G clipPath="url(#omBottomEggClip)">
                <Path
                  d="M 46 138 C 46 126, 58 120, 68 124 C 72 114, 88 114, 93 125 C 102 123, 110 130, 109 138 Z"
                  fill="url(#omCloudGradBottom)"
                  stroke="#C5AE91"
                  strokeWidth="1.5"
                />
                <Circle cx="76" cy="148" r="3.5" fill="#B59876" opacity="0.8" />
                <Circle cx="94" cy="155" r="2" fill="#B59876" opacity="0.7" />
                <Ellipse cx="126" cy="144" rx="6" ry="4.5" transform="rotate(-35 126 144)" fill="#B59876" opacity="0.85" />
                <Circle cx="116" cy="122" r="2.2" fill="#B59876" opacity="0.75" />
              </G>
              <Path
                d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z"
                fill="none"
                stroke="#6E5239"
                strokeWidth="3.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </G>
          </Svg>

          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { opacity: glowAnim, transform: [{ translateY: sparkTranslateY }] }]}
          >
            <Svg width={eggSize} height={eggSize} viewBox="0 0 200 200">
              <Circle cx="82" cy="96" r="3" fill="#E8B87D" />
              <Circle cx="105" cy="90" r="4.5" fill="#F4D092" />
              <Circle cx="122" cy="98" r="2.5" fill="#D9A066" />
            </Svg>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { transform: [{ translateY: lidY }, { rotate: lidRotate }] }]}
          >
            <Svg width={eggSize} height={eggSize} viewBox="0 0 200 200">
              <Defs>
                <LinearGradient id="omEggGradTop" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FFFBF5" />
                  <Stop offset="100%" stopColor="#F3E6D3" />
                </LinearGradient>
                <LinearGradient id="omCloudGradTop" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <Stop offset="100%" stopColor="#E4D2BA" stopOpacity="0.85" />
                </LinearGradient>
                <ClipPath id="omTopEggClip">
                  <Path d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z" />
                </ClipPath>
              </Defs>

              <G>
                <Path
                  d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z"
                  fill="url(#omEggGradTop)"
                />
                <G clipPath="url(#omTopEggClip)">
                  <Path
                    d="M 101 82 C 101 74, 110 71, 116 74 C 120 65, 134 65, 139 74 C 146 73, 154 77, 153 84 Z"
                    fill="url(#omCloudGradTop)"
                    stroke="#C5AE91"
                    strokeWidth="1.5"
                  />
                  <Ellipse cx="82" cy="58" rx="4" ry="3" transform="rotate(-25 82 58)" fill="#B59876" opacity="0.85" />
                  <Circle cx="67" cy="82" r="2.8" fill="#B59876" opacity="0.75" />
                  <Circle cx="92" cy="80" r="2" fill="#B59876" opacity="0.7" />
                  <Circle cx="118" cy="92" r="2.5" fill="#B59876" opacity="0.75" />
                  <Circle cx="98" cy="48" r="2" fill="#B59876" opacity="0.65" />
                </G>
                <Path
                  d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z"
                  fill="none"
                  stroke="#6E5239"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </G>
            </Svg>
          </Animated.View>
        </Animated.View>

        <View style={om.eggBtnLabel}>
          <Text style={om.eggBtnLabelTxt}>妝容籤</Text>
        </View>
      </Pressable>

      <Modal
        visible={stage === 'select' || stage === 'shake'}
        transparent
        animationType="fade"
        onRequestClose={() => {
          clearAllTimers();
          resetSelection();
          setStage('closed');
        }}
      >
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
                {OCCASIONS.map((o, idx) => {
                  const isFullWidth = OCCASIONS.length % 2 === 1 && idx === OCCASIONS.length - 1;
                  return (
                    <Pressable
                      key={o.val}
                      onPress={() => handleSelectOcc(o.val)}
                      style={[
                        om.chip,
                        isFullWidth && { width: '100%' },
                        occ === o.val && om.chipActive
                      ]}
                    >
                      <Text style={[om.chipTxt, occ === o.val && om.chipTxtActive]}>{o.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {occ && (
                <>
                  <Text style={om.sectionLabel}>今天的氛圍是？</Text>
                  <View style={om.chipGroup}>
                    {OCCASION_VIBES[occ].map(v => (
                      <Pressable
                        key={v.val}
                        onPress={() => setVibe(v.val)}
                        style={[om.chip, vibe === v.val && om.chipActive]}
                      >
                        <Text style={[om.chipTxt, vibe === v.val && om.chipTxtActive]}>{v.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}

              <Text style={om.sectionLabel}>今天體感溫度</Text>
              <View style={om.chipGroup}>
                {TEMPS.map(t => (
                  <Pressable
                    key={t.val}
                    onPress={() => setTemp(t.val)}
                    style={[om.chip, temp === t.val && om.chipActive]}
                  >
                    <Text style={[om.chipTxt, temp === t.val && om.chipTxtActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={handleDraw}
                disabled={!canDraw}
                style={[om.confirmBtn, !canDraw && { opacity: 0.4 }]}
              >
                <Text style={om.confirmBtnTxt}>開始求籤</Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <View style={om.boxWrapper}>
                <Animated.View style={[om.woodenStick, { transform: [{ translateY: stickAnim }] }]}>
                  <Text style={om.stickTxt}>{stickNum}</Text>
                </Animated.View>

                <Animated.View style={[om.cylinder, { transform: [{ rotate: boxRotate }, { translateY: boxY }] }]}>
                  <View style={om.cylinderTop} />
                  <View style={om.cylinderLabel}>
                    <Text style={om.cylinderTxt}>御{'\n'}神{'\n'}籤</Text>
                  </View>
                </Animated.View>
              </View>

              <View style={om.shakerHint}>
                <Text style={om.shakerHintTxt}>正在為你匹配今日靈感</Text>
              </View>
            </View>
          )}
        </View>
      </Modal>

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
            <View style={om.poemBox}>
              <Text style={om.poemTxt}>{result.poem}</Text>
            </View>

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

              <View style={om.outfitTip}>
                <Text style={om.outfitTipTxt}>{result.outfit.tip}</Text>
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <View style={om.blockTitleRow}>
                <View style={om.blockDot} />
                <Text style={om.blockTitle}>化妝包欽點單品</Text>
              </View>

              {result.makeup.length ? (
                result.makeup.map(m => (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      setStage('closed');
                      onOpenProduct(m);
                    }}
                    style={om.makeupCard}
                  >
                    {m.photo ? (
                      <Image source={{ uri: m.photo }} style={om.makeupPill} />
                    ) : (
                      <View
                        style={[
                          om.makeupPill,
                          {
                            backgroundColor: m.tone === '冷色調' ? '#E2C8FB' : '#F6B4C8',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }
                        ]}
                      >
                        <Text style={{ color: HEISEI.colors.ink, fontWeight: '800', fontSize: 11 }}>
                          {m.brand.slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      <Text style={om.makeupCat}>
                        今日欽點{m.category} / {m.tone}
                      </Text>
                      <Text style={om.makeupName}>
                        {m.brand} {m.name}
                      </Text>
                      <View style={om.makeupTex}>
                        <Text style={om.makeupTexTxt}>
                          收納：{m.zone}
                          {m.expiry ? ` / 效期 ${m.expiry}` : ''}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ))
              ) : (
                <Pressable
                  onPress={() => {
                    setStage('closed');
                    onGoAdd();
                  }}
                  style={om.emptyMakeup}
                >
                  <Text
                    style={{
                      color: HEISEI.colors.textMuted,
                      fontSize: 12,
                      fontWeight: '600',
                      textAlign: 'center',
                      lineHeight: 19
                    }}
                  >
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

// ==============================
// 樣式（燕麥奶白＋深焙咖啡棕）
// ==============================

const om = StyleSheet.create({
  eggBtn: {
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 8
  },
  eggVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B6F4E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4
  },
  eggBtnLabel: {
    backgroundColor: '#EFE8DC',
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 14,
    ...HEISEI.shadow
  },
  eggBtnLabelTxt: {
    fontSize: 14,
    fontWeight: '700',
    color: HEISEI.colors.ink,
    letterSpacing: 1
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(62, 50, 40, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  selectCard: {
    width: '100%',
    maxWidth: 375,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    ...HEISEI.shadow
  },
  selectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  selectTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: HEISEI.colors.text
  },
  closeBtn: {
    backgroundColor: '#F5EFE6',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  closeBtnTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: HEISEI.colors.textMuted
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: HEISEI.colors.text,
    marginBottom: 10
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 18
  },
  chip: {
    width: '48.2%',
    backgroundColor: '#F5EFE6',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center'
  },
  chipActive: {
    backgroundColor: HEISEI.colors.ink
  },
  chipTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: HEISEI.colors.text
  },
  chipTxtActive: {
    color: '#FFFFFF'
  },
  confirmBtn: {
    width: '100%',
    backgroundColor: HEISEI.colors.ink,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    ...HEISEI.shadow
  },
  confirmBtnTxt: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.4
  },
  boxWrapper: {
    width: 120,
    height: 210,
    alignItems: 'center',
    justifyContent: 'flex-end'
  },
  woodenStick: {
    position: 'absolute',
    top: 32,
    width: 18,
    height: 112,
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4AA8D',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    alignItems: 'center',
    paddingTop: 10
  },
  stickTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: HEISEI.colors.ink,
    lineHeight: 13,
    textAlign: 'center'
  },
  cylinder: {
    width: 90,
    height: 168,
    backgroundColor: '#E5D3BE',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#C4AA8D',
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...HEISEI.shadow
  },
  cylinderTop: {
    position: 'absolute',
    top: -6,
    width: 72,
    height: 11,
    backgroundColor: '#8B6F4E',
    borderRadius: 99
  },
  cylinderLabel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D6C9B8',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8
  },
  cylinderTxt: {
    fontWeight: '700',
    fontSize: 15,
    color: HEISEI.colors.ink,
    lineHeight: 20,
    textAlign: 'center'
  },
  shakerHint: {
    backgroundColor: HEISEI.colors.ink,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginTop: 22,
    ...HEISEI.shadow
  },
  shakerHintTxt: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4
  },
  poemBox: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 16,
    ...HEISEI.shadow
  },
  poemTxt: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
    color: HEISEI.colors.text
  },
  blockTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8
  },
  blockDot: {
    width: 7,
    height: 7,
    backgroundColor: HEISEI.colors.ink,
    borderRadius: 4
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: HEISEI.colors.text
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 16,
    ...HEISEI.shadow
  },
  swatchItem: {
    flex: 1,
    alignItems: 'center'
  },
  swatchCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginBottom: 6,
    ...HEISEI.shadow
  },
  swatchName: {
    fontSize: 11,
    fontWeight: '700',
    color: HEISEI.colors.text,
    textAlign: 'center'
  },
  swatchRole: {
    fontSize: 10,
    color: HEISEI.colors.textMuted,
    marginTop: 2
  },
  outfitTip: {
    backgroundColor: '#EFE8DC',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 8
  },
  outfitTipTxt: {
    fontSize: 12,
    lineHeight: 18,
    color: HEISEI.colors.text
  },
  makeupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...HEISEI.shadow
  },
  makeupPill: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F3ECE0'
  },
  makeupCat: {
    fontSize: 11,
    color: HEISEI.colors.textMuted,
    fontWeight: '600'
  },
  makeupName: {
    fontSize: 14,
    fontWeight: '700',
    color: HEISEI.colors.text,
    marginVertical: 2
  },
  makeupTex: {
    backgroundColor: '#F5EFE6',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignSelf: 'flex-start'
  },
  makeupTexTxt: {
    fontSize: 11,
    color: HEISEI.colors.textMuted,
    fontWeight: '600'
  },
  emptyMakeup: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D6C9B8',
    borderRadius: 14,
    padding: 16
  },
  paperActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12
  },
  btnSub: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#EFE8DC',
    alignItems: 'center'
  },
  btnSubTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: HEISEI.colors.text
  },
  btnMain: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: HEISEI.colors.ink,
    alignItems: 'center'
  },
  btnMainTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF'
  }
});