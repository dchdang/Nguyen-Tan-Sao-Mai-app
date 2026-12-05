# Hướng dẫn Xuất bản App Android - Nhạc sĩ Nguyễn Tấn Sao Mai

Ứng dụng đã được cấu hình sẵn đầy đủ chuẩn **Android PWA / TWA (Trusted Web Activity)** và **Capacitor Native Android** (`capacitor.config.ts`).

## Cách 1: Cài trực tiếp lên điện thoại Android (Nhanh nhất - Không cần qua CH Play)
1. Mở đường dẫn web ứng dụng bằng **Google Chrome** trên điện thoại Android.
2. Nhấn nút **"Cài App Android"** ngay trên thanh đầu trang (hoặc menu `⋮` -> **Cài đặt ứng dụng**).
3. Ứng dụng sẽ xuất hiện ngoài màn hình chính với biểu tượng **SM - Sao Mai** và chạy toàn màn hình như app gốc.

## Cách 2: Đóng gói file `.APK` / `.AAB` lên Google Play bằng PWABuilder (Khuyên dùng)
1. Truy cập [pwabuilder.com](https://www.pwabuilder.com/) và dán URL ứng dụng đã xuất bản của bạn.
2. Chọn **Package for Stores** -> **Android (Google Play / APK)**.
3. Tải file `.aab` (đăng lên Google Play Console) và `.apk` (cài trực tiếp trên Android).
4. Sao chép `SHA-256 fingerprint` từ Google Play Console vào file `public/.well-known/assetlinks.json` để ẩn hoàn toàn thanh địa chỉ trình duyệt khi mở app.

## Cách 3: Đóng gói bằng Capacitor & Android Studio
File `capacitor.config.ts` đã được cấu hình sẵn với Package ID `vn.nguyentansaomai.musicapp`. Chạy các lệnh sau trên máy tính đã cài Android Studio:

```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Sau đó trong Android Studio: chọn **Build -> Generate Signed Bundle / APK** để xuất file `.apk` hoặc `.aab`.
