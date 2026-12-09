// Firebase 專案設定：從 Firebase 主控台「專案設定 → 你的應用程式」複製過來。
// 這些值不是密碼，放在網頁上是正常的；資料安全靠 firestore.rules。
export const firebaseConfig = {
  apiKey: "AIzaSyDNcay-bFvz0e9nsjJ0FQp7eeVOhAePLyY",
  authDomain: "boardgame-bar.firebaseapp.com",
  projectId: "boardgame-bar",
  storageBucket: "boardgame-bar.firebasestorage.app",
  messagingSenderId: "649801619912",
  appId: "1:649801619912:web:8b1bd0df13b5f030d6c8fd",
  measurementId: "G-2ZLBPP7REV"
};

// 管理者的使用者 ID（在網站「我的帳號」裡可以複製）。也要填進 firestore.rules 的 isAdmin()。
export const ADMINS = ["bL9OyxjMtAdgZBAZNInlpMIzFpR2", "M6i7Fj3qanflagpWUozUD1uwrgB2"];
