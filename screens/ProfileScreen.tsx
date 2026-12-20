import React, { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEISEI, Product } from '../theme';
import { CandyButton, PastelCard } from '../components/HeiseiUI';

type AppProduct = Product & { useCount?: number };

type AuthState = {
  logged: boolean;
  isReg: boolean;
  name: string;
  email: string;
  pass: string;
  api: string;
  showApi: boolean;
};

type Props = {
  wifiForm: { ssid: string; password: string };
  setWifiForm: React.Dispatch<React.SetStateAction<{ ssid: string; password: string }>>;
  wifiUpdating: boolean;
  wifiStatusText: string;
  onUpdateBoxWifi: () => void;
  auth: AuthState;
  setAuth: React.Dispatch<React.SetStateAction<AuthState>>;
  onLogin: (provider?: string) => void;
  onSyncBackend: (path: '/api/sync' | '/api/test-notify') => void;
  onShowOnboarding: () => void;
  products: AppProduct[];
  usageLogs: Record<string, string[]>;
  collections: string[];
  categories: string[];
  finishedCount: number;
  unlockedCount: number;
  lv: number;
  lvTitle: string;
  googleDisabled: boolean;
  onGoogleLogin: () => void;
};

export const ProfileScreen: React.FC<Props> = ({
  wifiForm,
  setWifiForm,
  wifiUpdating,
  wifiStatusText,
  onUpdateBoxWifi,
  auth,
  setAuth,
  onLogin,
  onSyncBackend,
  onShowOnboarding,
  products,
  usageLogs,
  collections,
  categories,
  finishedCount,
  unlockedCount,
  lv,
  lvTitle,
  googleDisabled, // <-- 補上這行
  onGoogleLogin,  // <-- 補上這行
}) => {
  const [showWifiPass, setShowWifiPass] = useState(false);
  return (
    <>
      {/* 智慧收納盒 Wi-Fi 獨立設定區（登入前後皆可設定） */}
      <PastelCard tone="sky" style={{ padding: 18, marginBottom: 14 }}>
        <View style={[s.row, { marginBottom: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="wifi" size={18} color={HEISEI.colors.text} />
            <Text style={s.secTitle}>智慧收納盒 Wi-Fi</Text>
          </View>
          <View style={s.statusPill}>
            <Text style={s.pillTxt}>遠端換網</Text>
          </View>
        </View>
        <Text style={[s.sub, { marginBottom: 12 }]}>
          {wifiStatusText}{'\n'}※ ESP32 僅支援 2.4GHz Wi-Fi（手機熱點請開啟相容性）
        </Text>

        <TextInput
          value={wifiForm.ssid}
          onChangeText={(v) => setWifiForm((f) => ({ ...f, ssid: v }))}
          placeholder="Wi-Fi 名稱 (SSID)"
          placeholderTextColor={HEISEI.colors.textMuted}
          autoCapitalize="none"
          style={[s.input, { marginBottom: 8, backgroundColor: '#FFFFFF' }]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <TextInput
            value={wifiForm.password}
            onChangeText={(v) => setWifiForm((f) => ({ ...f, password: v }))}
            placeholder="Wi-Fi 密碼（無密碼可留空）"
            placeholderTextColor={HEISEI.colors.textMuted}
            secureTextEntry={!showWifiPass}
            autoCapitalize="none"
            style={[s.input, { flex: 1, backgroundColor: '#FFFFFF' }]}
          />
          <Pressable
            onPress={() => setShowWifiPass((v) => !v)}
            style={s.eyeBtn}
          >
            <Ionicons
              name={showWifiPass ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={HEISEI.colors.text}
            />
          </Pressable>
        </View>

        <CandyButton
          tone="melon"
          label={wifiUpdating ? '傳送中...' : '更新收納盒網路'}
          onPress={onUpdateBoxWifi}
        />
      </PastelCard>

      {!auth.logged ? (
        <PastelCard style={{ padding: 20, marginTop: 4 }}>
          <View style={{ alignItems: 'center', marginBottom: 18 }}>
            <Text style={s.logoTxt}>NOVERDUE</Text>
            <Text style={[s.sub, { marginTop: 6, textAlign: 'center' }]}>
              登入開啟雲端化妝櫃與 30 天到期自動寄信提醒
            </Text>
          </View>
          {auth.isReg && (
            <TextInput
              value={auth.name}
              onChangeText={(v) => setAuth((a) => ({ ...a, name: v }))}
              placeholder="顯示暱稱"
              placeholderTextColor={HEISEI.colors.textMuted}
              style={[s.input, { marginBottom: 10 }]}
            />
          )}
          <TextInput
            value={auth.email}
            onChangeText={(v) => setAuth((a) => ({ ...a, email: v }))}
            placeholder="Gmail 信箱"
            placeholderTextColor={HEISEI.colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={[s.input, { marginBottom: 10 }]}
          />
          <TextInput
            value={auth.pass}
            onChangeText={(v) => setAuth((a) => ({ ...a, pass: v }))}
            placeholder="密碼（至少 4 碼）"
            placeholderTextColor={HEISEI.colors.textMuted}
            secureTextEntry
            style={s.input}
          />
          <CandyButton
            tone="melon"
            label={auth.isReg ? '註冊並登入' : '登入帳號'}
            style={{ marginTop: 14 }}
            onPress={() => onLogin()}
          />
          <CandyButton
            tone="cream"
            label="透過 Apple 帳號繼續"
            style={{ marginTop: 12, marginBottom: 8 }}
            onPress={() => onLogin('Apple')}
          />
          <CandyButton
            tone="pink"
            label="透過 Google 帳號繼續"
            disabled={googleDisabled}
            onPress={onGoogleLogin}
          />
          <Pressable
            onPress={() => setAuth((a) => ({ ...a, isReg: !a.isReg }))}
            style={{ marginTop: 18, alignItems: 'center' }}
          >
            <Text style={s.sub}>
              {auth.isReg ? '已經有帳號了？立即登入' : '還沒有帳號嗎？註冊新帳號'}
            </Text>
          </Pressable>
          <Pressable onPress={onShowOnboarding} style={s.onboardPill}>
            <Ionicons name="help-circle-outline" size={14} color={HEISEI.colors.text} />
            <Text style={s.pillTxt}>重新觀看新手引導</Text>
          </Pressable>
        </PastelCard>
      ) : (
        <>
          <PastelCard tone="yellow" style={{ padding: 16, marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={s.avatarCircle}>
                <Text style={s.avatarTxt}>{auth.name.slice(0, 2).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around' }}>
                {([[products.length, '單品'], [finishedCount, '空瓶'], [unlockedCount, '徽章']] as [number, string][]).map(
                  ([n, l]) => (
                    <View key={l} style={{ alignItems: 'center' }}>
                      <Text style={s.statNum}>{n}</Text>
                      <Text style={s.sub}>{l}</Text>
                    </View>
                  )
                )}
              </View>
            </View>
            <Text style={[s.title, { fontSize: 16, marginTop: 12 }]}>{auth.name}</Text>
            <Text style={s.sub}>{auth.email} / Lv.{lv} {lvTitle}</Text>
          </PastelCard>

          <PastelCard style={s.box}>
            {(
              [
                ['立即同步化妝櫃至雲端', () => onSyncBackend('/api/sync')],
                ['發送 30 天到期提醒測試信', () => onSyncBackend('/api/test-notify')],
                [
                  '匯出備份 JSON',
                  () =>
                    Share.share({
                      message: JSON.stringify({
                        email: auth.email,
                        products,
                        usageLogs,
                        collections,
                        categories,
                      }),
                    }),
                ],
                ['重新觀看新手引導', onShowOnboarding],
                [
                  `設定後端伺服器 IP（目前 ${auth.api}）`,
                  () => setAuth((a) => ({ ...a, showApi: !a.showApi })),
                ],
              ] as [string, () => void][]
            ).map(([label, action], i) => (
              <Pressable key={label} style={s.aiRow} onPress={action}>
                <Text style={i === 4 ? s.sub : s.txt}>{label}</Text>
              </Pressable>
            ))}
            {auth.showApi && (
              <TextInput
                value={auth.api}
                onChangeText={(v) => setAuth((a) => ({ ...a, api: v }))}
                placeholder="https://noverdue-api.onrender.com"
                placeholderTextColor={HEISEI.colors.textMuted}
                autoCapitalize="none"
                style={[s.input, { marginTop: 8 }]}
              />
            )}
            <Pressable
              style={[s.aiRow, { borderBottomWidth: 0 }]}
              onPress={() => setAuth((a) => ({ ...a, logged: false }))}
            >
              <Text style={s.logoutTxt}>登出帳號</Text>
            </Pressable>
          </PastelCard>
        </>
      )}
    </>
  );
};

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secTitle: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text, letterSpacing: 0.3 },
  title: { fontSize: 15, color: HEISEI.colors.text, fontWeight: '600' },
  txt: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '500' },
  sub: { fontSize: 13, color: HEISEI.colors.textMuted, fontWeight: '400' },
  pillTxt: { fontSize: 12, color: HEISEI.colors.text, fontWeight: '500' },
  statusPill: { borderRadius: 10, backgroundColor: '#F3ECE0', paddingHorizontal: 10, paddingVertical: 4 },
  input: { backgroundColor: '#F5EFE6', borderRadius: 12, padding: 14, color: HEISEI.colors.text, fontSize: 15, fontWeight: '400' },
  eyeBtn: { width: 46, height: 48, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  logoTxt: { fontSize: 22, fontWeight: '800', letterSpacing: 2, color: HEISEI.colors.text },
  onboardPill: { marginTop: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: HEISEI.colors.glassBlue, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
  avatarCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: HEISEI.colors.cream, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: HEISEI.colors.text, fontSize: 18, fontWeight: '800' },
  statNum: { color: HEISEI.colors.text, fontSize: 20, fontWeight: '800' },
  box: { padding: 18, marginBottom: 14 },
  aiRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: '#EDE5D8' },
  logoutTxt: { color: HEISEI.colors.danger, fontSize: 13, fontWeight: '800' },
});