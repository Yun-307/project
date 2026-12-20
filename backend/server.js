/* ==========================================================================
   NOVERDUE V2.1 - BACKEND NODE.JS + MONGODB ATLAS (user_products) + GMAIL
   ========================================================================== */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const cron = require('node-cron');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type'] }));
app.use(express.json({ limit: '15mb' }));
app.use(express.static(__dirname));

// 連接 MongoDB Atlas 雲端資料庫（對齊原本的 noverdue / user_products 集合）
const MONGODB_URI = process.env.MONGODB_URI;
let usersCollection = null;

async function connectDB() {
  if (!MONGODB_URI) {
    console.warn('[警告] 尚未設定 MONGODB_URI，資料將無法永久保存！');
    return;
  }
  try {
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db('noverdue');
    usersCollection = db.collection('user_products');
    console.log('[系統啟動] 已成功連線至 MongoDB 雲端資料庫 (noverdue.user_products)');
  } catch (err) {
    console.error('[錯誤] 連線 MongoDB 失敗:', err);
  }
}

// Gmail SMTP 寄信器設定（相容兩組環境變數名稱）
const mailUser = process.env.SENDER_EMAIL || process.env.GMAIL_USER;
const mailPass = process.env.SENDER_PASSWORD || process.env.GMAIL_APP_PASS;

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: mailUser, pass: mailPass }
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[char]);
}

// 1. 寫入與同步資料 API
app.post('/api/sync', async (req, res) => {
  const { email, products, collections, gamification, communityReviews, trust } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail) || !Array.isArray(products)) {
    return res.status(400).json({ success: false, message: '參數不正確' });
  }
  if (!usersCollection) {
    return res.status(503).json({ success: false, message: '資料庫尚未連線完成' });
  }

  try {
    const updateFields = {
      email: normalizedEmail,
      products,
      updatedAt: new Date()
    };
    if (Array.isArray(collections)) updateFields.collections = collections;
    if (gamification) updateFields.gamification = gamification;
    if (Array.isArray(communityReviews)) updateFields.communityReviews = communityReviews;
    if (trust) updateFields.trust = trust;

    await usersCollection.updateOne(
      { email: normalizedEmail },
      { $set: updateFields },
      { upsert: true }
    );
    console.log(`[資料同步] 使用者 ${normalizedEmail} 已寫入 MongoDB 共 ${products.length} 筆資料`);
    res.json({ success: true, message: '資料同步完成' });
  } catch (err) {
    console.error('[錯誤] 寫入資料庫失敗:', err);
    res.status(500).json({ success: false, message: '資料庫寫入失敗' });
  }
});

// 2. 讀取會員雲端資料 API（無資料時明確回傳 products: null 供前端防覆蓋判斷）
app.get('/api/data', async (req, res) => {
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Email 格式不正確' });
  }
  if (!usersCollection) {
    return res.status(503).json({ success: false, message: '資料庫尚未連線完成' });
  }

  try {
    const userDoc = await usersCollection.findOne({ email });
    if (!userDoc) {
      return res.json({ success: true, products: null });
    }
    res.json({
      success: true,
      products: Array.isArray(userDoc.products) ? userDoc.products : [],
      collections: userDoc.collections || ['全部', '日常必備', '底妝精選', '晚間修護'],
      gamification: userDoc.gamification || null,
      communityReviews: userDoc.communityReviews || []
    });
  } catch (err) {
    console.error('[錯誤] 讀取資料庫失敗:', err);
    res.status(500).json({ success: false, message: '資料庫讀取失敗' });
  }
});

// 3. 過期提醒寄信邏輯（改用 Resend HTTPS API，徹底解決 Render Connection timeout）
// 3. 過期提醒寄信邏輯（改用 Brevo HTTPS API，可寄給任何 Gmail 且無 timeout 問題）
async function sendExpiryEmail(userEmail, expiringProducts) {
  const brevoApiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.SENDER_EMAIL || 'shirleygirl307@gmail.com'; // 必須是在 Brevo 驗證過的寄件人信箱

  if (!brevoApiKey) {
    console.warn('[警告] 尚未設定 BREVO_API_KEY，略過寄信');
    return false;
  }

  const expiredList = expiringProducts.filter(p => p.diffDays < 0);
  const soonList = expiringProducts.filter(p => p.diffDays >= 0);

  const productRows = expiringProducts.map(p => {
    const isExpired = p.diffDays < 0;
    const statusText = isExpired
      ? `已過期 ${Math.abs(p.diffDays)} 天`
      : (p.diffDays === 0 ? '今天到期' : `剩餘 ${p.diffDays} 天`);
    const badgeColor = isExpired ? '#f43f5e' : '#f59e0b';

    return `
      <tr style="border-bottom: 1px solid #334155;">
        <td style="padding: 10px; color: #ffffff;"><b>${escapeHtml(p.brand)}</b> ${escapeHtml(p.name)}</td>
        <td style="padding: 10px; color: #e2e8f0;">${escapeHtml(p.effectiveExpiry || p.expiry)}</td>
        <td style="padding: 10px; color: ${badgeColor}; font-weight: bold;">${statusText}</td>
        <td style="padding: 10px; color: #94a3b8;">${escapeHtml(p.zone || '未指定')}</td>
      </tr>`;
  }).join('');

  const subjectParts = [];
  if (expiredList.length > 0) subjectParts.push(`${expiredList.length} 件已過期`);
  if (soonList.length > 0) subjectParts.push(`${soonList.length} 件即將過期`);

  const htmlContent = `
    <div style="background-color: #0f172a; padding: 24px; color: #f8fafc; font-family: sans-serif; border-radius: 12px;">
      <h2 style="color: #e6c8b7; margin-top: 0;">NOVERDUE 效期到期提醒</h2>
      <p style="font-size: 13px; color: #cbd5e1;">以下商品已過期或進入 30 天內到期倒數（含開封 PAO 計算），請留意使用狀態並適時封存或整理：</p>
      <table style="width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px;">
        <thead>
          <tr style="border-bottom: 2px solid #475569; text-align: left; color: #94a3b8;">
            <th style="padding: 8px;">品牌 / 品名</th>
            <th style="padding: 8px;">實際到期日</th>
            <th style="padding: 8px;">狀態</th>
            <th style="padding: 8px;">收納區</th>
          </tr>
        </thead>
        <tbody>${productRows}</tbody>
      </table>
      <p style="font-size: 12px; color: #64748b; margin-top: 20px; text-align: center;">此信件由 NOVERDUE 智慧管理系統自動發送，請勿直接回覆。</p>
    </div>`;

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoApiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        sender: { name: 'NOVERDUE 智慧管家', email: senderEmail },
        to: [{ email: userEmail }],
        subject: `【NOVERDUE 提醒】您的美妝品有 ${subjectParts.join('、')}！`,
        htmlContent: htmlContent
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error(`[失敗] Brevo API 錯誤:`, data);
      return false;
    }

    console.log(`[成功] 已透過 Brevo 發送過期提醒郵件至: ${userEmail} (ID: ${data.messageId})`);
    return true;
  } catch (error) {
    console.error(`[失敗] 發送郵件至 ${userEmail} 發生錯誤:`, error.message);
    return false;
  }
}

async function checkAndNotifyAllUsers(targetEmail = null) {
  if (!usersCollection) return { attempted: 0 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const query = targetEmail ? { email: targetEmail } : {};
  const allUsers = await usersCollection.find(query).toArray();

  const notifications = allUsers.map(async userDoc => {
    const products = userDoc.products || [];
    const expiringProducts = products
      .map(p => {
        const targetDate = p && (p.effectiveExpiry || p.expiry);
        if (!targetDate || p.status === 'finished' || typeof targetDate !== 'string') return null;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return null;
        const [y, m, d] = targetDate.split('-').map(Number);
        const expDate = new Date(y, m - 1, d);
        expDate.setHours(0, 0, 0, 0);
        const diffDays = Math.round((expDate - today) / 86400000);
        return diffDays <= 30 ? { ...p, diffDays } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.diffDays - b.diffDays); // 最緊急（已過期最久）的排在最前面

    if (expiringProducts.length > 0) {
      return await sendExpiryEmail(userDoc.email, expiringProducts);
    }
    return false;
  });

  const results = await Promise.all(notifications);
  return { attempted: results.filter(Boolean).length };
}

// 排程改為台灣時間每日早上 9:00 執行
cron.schedule('0 9 * * *', () => {
  checkAndNotifyAllUsers().catch(error => console.error('[排程錯誤]', error));
}, { timezone: 'Asia/Taipei' });

// 修正回呼叫 checkAndNotifyAllUsers(email)，才能正確撈出使用者的過期商品並寄信
app.post('/api/test-notify', async (req, res) => {
  const email = typeof (req.body && req.body.email) === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: 'Email 格式不正確' });
  try {
    const result = await checkAndNotifyAllUsers(email);
    res.json({ success: true, message: result.attempted ? `已成功寄出 ${result.attempted} 封通知` : '目前沒有符合條件的商品' });
  } catch (error) {
    res.status(500).json({ success: false, message: '測試通知執行失敗' });
  }
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`NOVERDUE V2.1 後端服務已啟動於 http://localhost:${PORT}`);
  });
});