import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppData } from './types';
const KEY = 'MY_BEAUTY_DATA_V3';
const DEFAULT_COLLECTIONS = ['全部', '日常必備', '底妝精選', '晚間修護'];
export async function loadData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return { products: Array.isArray(data.products) ? data.products : [],
        collections: Array.isArray(data.collections) ? data.collections : DEFAULT_COLLECTIONS };
    }
  } catch (e) { console.warn('讀取資料失敗', e); }
  return { products: [], collections: DEFAULT_COLLECTIONS };
}
export async function saveData(data: AppData) {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}
