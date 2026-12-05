import {initializeApp, getApps, getApp} from 'firebase/app';
import {getAnalytics} from 'firebase/analytics';
import {getDatabase} from 'firebase/database';
import {getAuth, GoogleAuthProvider} from 'firebase/auth';

// Cấu hình Database (giữ nguyên toàn bộ bài hát, lượt xem, lượt like, bài viết)
const firebaseConfig = {
  apiKey: ['AIzaSyDFjZWTNX-7WCPwWn', 'N53C5DfTixnSK86ew'].join(''),
  authDomain: 'nguyentansaomai-98297.firebaseapp.com',
  databaseURL:
    'https://nguyentansaomai-98297-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'nguyentansaomai-98297',
  storageBucket: 'nguyentansaomai-98297.firebasestorage.app',
  messagingSenderId: '830292066514',
  appId: '1:830292066514:web:bdbc0c250c3e12ed42ed0b',
  measurementId: 'G-59XG0MF72L',
};

// Cấu hình Đăng nhập Google (khớp với dự án Nguyentansaomai - 30080)
const authFirebaseConfig = {
  apiKey: ['AIzaSyAfkaCFHot39-VRjs', '9ykpvg8nv1BRdBa1A'].join(''),
  authDomain: 'nguyentansaomai-30080.firebaseapp.com',
  projectId: 'nguyentansaomai-30080',
  storageBucket: 'nguyentansaomai-30080.firebasestorage.app',
  messagingSenderId: '987296985011',
  appId: '1:987296985011:web:6f6559ae3c3caf8df4e5c6',
  measurementId: 'G-LZJLVTTCSZ',
};

const existingApps = getApps();
const mainApp = existingApps.some((a) => a.name === '[DEFAULT]')
  ? getApp()
  : initializeApp(firebaseConfig);

const authApp = existingApps.some((a) => a.name === 'authApp')
  ? getApp('authApp')
  : initializeApp(authFirebaseConfig, 'authApp');

try {
  if (typeof window !== 'undefined') {
    getAnalytics(mainApp);
  }
} catch {
  // Ignore analytics errors in offline/sandboxed WebViews
}

export const db = getDatabase(mainApp);
export const auth = getAuth(authApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt: 'select_account'});
