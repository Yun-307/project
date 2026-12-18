import { Platform } from 'react-native';

export const COMMUNITY_API_URL =
  'https://script.google.com/macros/s/AKfycbwwhCgMGQ5Z1ZNa9i3XRoiWzzLCu5jHcZlN1EDCSefVbVEDasiTXvxzzoVCnVljfr8OMA/exec';

export interface Product {
  id: string;
  brand: string;
  name: string;
  category: string;
  tone: string;
  zone: string;
  expiry: string;
  photo: string;
  notes: string;
  status: 'using' | 'finished';
  collections: string[];
  liked?: boolean;
  rating?: number;
  review?: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  timestamp: string;
  anonName: string;
  persona: string;
  brand: string;
  name: string;
  category: string;
  rating: number;
  tags: string[];
  text: string;
  likes: number;
}

export type Tab = 'dashboard' | 'products' | 'stats' | 'records' | 'profile';
export type Tone = 'cream' | 'melon' | 'pink' | 'yellow' | 'lilac' | 'sky';
export type TempKey = 'cold' | 'cool' | 'warm' | 'hot';

export const DEFAULT_CATEGORIES = ['口紅', '粉底液', '眼影盤', '腮紅', '保養', '其他'];
export const CAT_TONES: Tone[] = ['pink', 'melon', 'yellow', 'lilac', 'sky', 'cream'];

export const PERSONA_OPTIONS = ['乾肌代表', '油肌代表', '混肌代表', '敏感肌代表', '暖皮女孩', '冷皮女孩'];
export const REVIEW_TAGS = [
  '顯色度高', '不暗沉', '很保濕', '控油持妝', '不沾杯',
  'CP值高', '敏感肌友善', '服貼自然', '回購推薦', '容易飛粉'
];

export const PX = 3;

export const HEISEI = {
  colors: {
    bg: '#9ED6E6',
    bgMid: '#B9E5E8',
    bgSoft: '#D6F3EC',
    cream: '#FFFDF7',
    glass: 'rgba(255, 253, 247, 0.72)',
    glassBlue: 'rgba(235, 249, 252, 0.78)',
    dock: 'rgba(104, 152, 168, 0.44)',
    melon: '#95E4BC',
    pink: '#F6B4C8',
    yellow: '#F8EA96',
    peach: '#F9CFA8',
    lilac: '#E2C8FB',
    sky: '#AEE1F4',
    text: '#2E6273',
    textMuted: '#5D8D9C',
    border: '#FFFDF7',
    danger: '#E57F93',
    ink: '#1E3F4B'
  },
  radius: { xl: 20, lg: 16, pill: 999 },
  shadow: Platform.select({
    ios: { shadowColor: '#3D7B8E', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.11, shadowRadius: 7 },
    android: { elevation: 2 }
  })
};

export const TONE_BG: Record<Tone, string> = {
  cream: HEISEI.colors.glass,
  melon: 'rgba(149, 228, 188, 0.44)',
  pink: 'rgba(246, 180, 200, 0.44)',
  yellow: 'rgba(248, 234, 150, 0.52)',
  lilac: 'rgba(226, 200, 251, 0.44)',
  sky: 'rgba(174, 225, 244, 0.48)'
};

export const getTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const getDaysLeft = (d: string) => {
  if (!d) return 9999;
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const diff = new Date(d).getTime() - t.getTime();
  return Number.isNaN(diff) ? 9999 : Math.ceil(diff / 86400000);
};