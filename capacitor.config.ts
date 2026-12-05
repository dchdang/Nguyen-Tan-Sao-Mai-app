// Capacitor configuration for packaging as a native Android APK / AAB
// Run: npm run build && npx cap add android && npx cap sync android && npx cap open android
const config = {
  appId: 'vn.nguyentansaomai.musicapp',
  appName: 'Nguyễn Tấn Sao Mai',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#1a252f',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
    allowNavigation: [
      '*.youtube.com',
      '*.ytimg.com',
      '*.firebaseapp.com',
      '*.firebasedatabase.app',
      'accounts.google.com',
    ],
  },
};

export default config;
