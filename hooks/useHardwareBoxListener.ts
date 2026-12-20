import { useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';
import { Product } from '../theme';

const LAST_SYNCED_CYCLES_KEY = 'NOVERDUE_BOX_SYNCED_CYCLES_V1';

const firebaseConfig = {
  apiKey: "AIzaSyDpHdAnfcEkRnFZ-h2frqOy2ERCY5e2L9M",
  authDomain: "project-12428-d41b9.firebaseapp.com",
  databaseURL: "https://project-12428-d41b9-default-rtdb.firebaseio.com",
  projectId: "project-12428-d41b9",
  storageBucket: "project-12428-d41b9.firebasestorage.app",
  messagingSenderId: "869399173572",
  appId: "1:869399173572:web:bfdd483b16eeb823906c91",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getDatabase(app);

// 將 "1區"、"zone_1"、"A區" 統一轉為數字編號字串（A=1, B=2, C=3...）
const normalizeZone = (zoneStr?: string): string => {
  const s = String(zoneStr || '').trim().toUpperCase();
  if (/^[A-T]區?$/.test(s)) {
    const num = s.charCodeAt(0) - 64; // A->1, B->2, C->3
    return `${num}區`;
  }
  const num = parseInt(s.replace(/\D/g, ''), 10);
  return num >= 1 && num <= 20 ? `${num}區` : '1區';
};

export interface UseHardwareBoxOptions {
  products: (Product & { useCount?: number })[];
  isProductExpired: (p: Product) => boolean;
  onProductUsed: (productId: string, addCount: number, zoneKey: string) => void;
  dbPath?: string;
}

export function useHardwareBoxListener({
  products,
  isProductExpired,
  onProductUsed,
  dbPath = '/',
}: UseHardwareBoxOptions) {
  const productsRef = useRef(products);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    const boxRef = ref(db, dbPath);

    const unsubscribe = onValue(
      boxRef,
      async (snapshot) => {
        const rawData = snapshot.val();
        if (!rawData || typeof rawData !== 'object') return;

        const zonesSource = rawData.cabinet || rawData.zones || rawData.box || rawData;
        const rawSynced = await AsyncStorage.getItem(LAST_SYNCED_CYCLES_KEY);
        const syncedMap: Record<string, boolean | number> = rawSynced ? JSON.parse(rawSynced) : {};
        let syncedMapChanged = false;

        for (let i = 1; i <= 20; i++) {
          const node =
            zonesSource[`slot_${i}`] ??
            zonesSource[`zone_${i}`] ??
            zonesSource[`zone${i}`] ??
            zonesSource[`grid${i}`] ??
            zonesSource[String(i)];

          if (node === undefined || node === null) continue;
          const zoneKey = `${i}區`;

          // 模式 A：微動開關布林值 { present: true/false }
          if (typeof node === 'object' && typeof node.present === 'boolean') {
            const currentPresent = node.present;
            const prevPresent = syncedMap[zoneKey];

            if (typeof prevPresent !== 'boolean') {
              syncedMap[zoneKey] = currentPresent;
              syncedMapChanged = true;
              continue;
            }

            if (currentPresent !== prevPresent) {
              syncedMap[zoneKey] = currentPresent;
              syncedMapChanged = true;

              // true (放著) -> false (拿走使用)
              if (prevPresent === true && currentPresent === false) {
                const targetProduct = productsRef.current.find(
                  (p) =>
                    normalizeZone(p.zone) === zoneKey &&
                    p.status === 'using' &&
                    !isProductExpired(p)
                );

                if (targetProduct) {
                  onProductUsed(targetProduct.id, 1, zoneKey);
                }
              }
            }
            continue;
          }

          // 模式 B：累計數字相容邏輯
          const currentCycle =
            typeof node === 'number'
              ? node
              : Number(node.cycleCount ?? node.count ?? node.takeCount ?? node.uses ?? 0);

          if (Number.isNaN(currentCycle)) continue;

          if (typeof syncedMap[zoneKey] !== 'number') {
            syncedMap[zoneKey] = currentCycle;
            syncedMapChanged = true;
            continue;
          }

          const diff = currentCycle - (syncedMap[zoneKey] as number);
          if (diff > 0) {
            syncedMap[zoneKey] = currentCycle;
            syncedMapChanged = true;

            const targetProduct = productsRef.current.find(
              (p) =>
                normalizeZone(p.zone) === zoneKey &&
                p.status === 'using' &&
                !isProductExpired(p)
            );

            if (targetProduct) {
              onProductUsed(targetProduct.id, diff, zoneKey);
            }
          }
        }

        if (syncedMapChanged) {
          await AsyncStorage.setItem(LAST_SYNCED_CYCLES_KEY, JSON.stringify(syncedMap));
        }
      },
      (error) => {
        console.error('[Firebase RTDB 監聽錯誤]:', error);
      }
    );

    return () => unsubscribe();
  }, [dbPath]);
}