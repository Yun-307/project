# MY BEAUTY — React Native / Expo 版本

這份專案是將原始 ZIP 中 `pages/merge` 的 MY BEAUTY 化妝品管理介面，改寫成 React Native 元件，使用 Expo 開發，可在 Android、iOS 手機執行。

## 已轉換的功能
- 黑白 iPhone 風格介面、底部分頁導覽
- 化妝品新增、編輯、刪除與詳細資料
- 從手機相簿選擇商品照片
- 品牌、名稱、類別、色調、收納區域、有效期限、備註
- 自訂收藏分類（目前先提供預設分類選取）
- 使用中／使用完畢狀態
- 使用完畢後評分與心得，可稍後補填
- 總覽統計、30 天內到期清單、最近新增
- AsyncStorage 本機資料持久化

## 執行方式
需要先安裝 Node.js。解壓縮後在此資料夾開啟終端機：

```bash
npm install
npx expo start
```

接著用手機安裝 **Expo Go**，掃描終端機顯示的 QR Code。也可以在 Android 模擬器執行 `npm run android`。

## 原始專案中需要另外處理的部分
1. 原本的 Google Identity Services 是網頁登入 SDK，不能直接沿用到 React Native。若要保留 Google 登入，需要建立 OAuth 用戶端並改用原生 Google 登入流程；目前此版本尚未接上登入。
2. `server.js` 的郵件提醒後端仍是獨立 Node.js 服務，並且原始版本使用記憶體物件存放同步資料，伺服器重啟後資料會消失。手機不能用 `localhost:3000` 連到開發電腦，正式串接時要改成可從手機連線的 API 網址。
3. 原始網頁中的 AI 膚況分析／AI 推薦及電子郵件排程並未在此版實作成手機端功能。此版「今日推薦」目前以到期提醒與使用中商品整理呈現。
4. 原始 HTML 使用 Tailwind CSS、DOM 操作及 `localStorage`；React Native 不支援這些網頁 API，因此已改用 `StyleSheet`、React state、`Pressable`、`TextInput`、`AsyncStorage` 等原生寫法。

## 資料位置
資料目前存在手機 App 的 AsyncStorage。解除安裝 App 或清除 App 資料可能會清除本機資料。此版本尚未提供雲端同步或跨裝置備份。
