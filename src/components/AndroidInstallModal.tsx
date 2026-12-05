import React, {useState} from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Package,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Chế độ ngoại tuyến — Đang dùng dữ liệu đã lưu</span>
    </div>
  );
};

interface PWAInstallButtonProps {
  onOpenModal: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenModal,
}) => {
  const {isInstallable, isInstalled, install} = usePWAInstall();

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        onOpenModal();
      }
      return;
    }
    onOpenModal();
  };

  if (isInstalled) {
    return (
      <button
        type="button"
        onClick={onOpenModal}
        className="min-h-[40px] px-3.5 md:px-4 py-2 rounded-full bg-[#c5a059]/20 border border-[#c5a059] text-[#f5dfb0] hover:bg-[#c5a059] hover:text-[#1a252f] font-bold text-xs md:text-sm flex items-center gap-1.5 md:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Package className="w-4 h-4" />
        <span>Xuất APK</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="min-h-[40px] px-3.5 md:px-4 py-2 rounded-full bg-[#c5a059] text-[#1a252f] hover:bg-[#d7b672] font-bold text-xs md:text-sm flex items-center gap-1.5 md:gap-2 shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      <Download className="w-4 h-4" />
      <span>Cài App Android</span>
    </button>
  );
};

interface AndroidInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidInstallModal: React.FC<AndroidInstallModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'install' | 'publish'>('install');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!isOpen) return null;

  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin : '';
  const capacitorCmd =
    'npm install && npm install @capacitor/core @capacitor/cli @capacitor/android && npm run build && npx cap add android && npx cap sync android && npx cap open android';

  const copyText = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-modal-title"
      className="fixed inset-0 z-[115] flex items-end md:items-center justify-center bg-black/65 backdrop-blur-xs p-0 md:p-4"
    >
      <div className="w-full md:max-w-lg rounded-t-3xl md:rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden">
        {/* Grab handle on mobile */}
        <div className="md:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Biểu tượng ứng dụng Sao Mai"
              className="w-11 h-11 rounded-xl border border-[#c5a059]/40 shrink-0"
            />
            <div className="min-w-0">
              <h3
                id="android-modal-title"
                className="text-lg font-bold text-[#1a252f] leading-tight"
              >
                App Android — Sao Mai
              </h3>
              <p className="text-xs text-slate-500">
                Chuẩn PWA / TWA &amp; Capacitor Android
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại cài đặt Android"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('install')}
              className={`min-h-[40px] rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'install'
                  ? 'bg-[#1a252f] text-[#c5a059] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Cài trên điện thoại</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('publish')}
              className={`min-h-[40px] rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'publish'
                  ? 'bg-[#1a252f] text-[#c5a059] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Xuất APK / CH Play</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-700 leading-relaxed">
          {activeTab === 'install' ? (
            <>
              {isInstalled ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-900 font-medium">
                  Ứng dụng đang chạy ở chế độ App độc lập (Standalone) trên thiết
                  bị của bạn.
                </div>
              ) : isInstallable ? (
                <div className="rounded-xl bg-[#1a252f] text-white p-4 space-y-3">
                  <p className="text-sm text-slate-200">
                    Thiết bị của bạn hỗ trợ cài đặt trực tiếp ứng dụng lên màn
                    hình chính Android chỉ với 1 chạm:
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) onClose();
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-[#c5a059] text-[#1a252f] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#d7b672] transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Cài đặt App ngay</span>
                  </button>
                </div>
              ) : null}

              {isIOS ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                  <p className="font-bold text-[#1a252f]">
                    Hướng dẫn cài trên iPhone / iPad (Safari):
                  </p>
                  <ol className="list-decimal pl-5 space-y-1.5 text-slate-600">
                    <li>
                      Nhấn biểu tượng <strong>Chia sẻ (Share)</strong> ở thanh
                      công cụ Safari.
                    </li>
                    <li>
                      Cuộn xuống chọn{' '}
                      <strong>Thêm vào Màn hình chính</strong> (Add to Home
                      Screen).
                    </li>
                    <li>
                      Nhấn <strong>Thêm</strong> để mở ứng dụng toàn màn hình.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                  <p className="font-bold text-[#1a252f]">
                    Hướng dẫn cài trên điện thoại Android (Chrome):
                  </p>
                  <ol className="list-decimal pl-5 space-y-1.5 text-slate-600">
                    <li>
                      Mở địa chỉ ứng dụng này bằng <strong>Google Chrome</strong>{' '}
                      trên Android.
                    </li>
                    <li>
                      Nhấn biểu tượng menu <strong>⋮</strong> ở góc trên bên
                      phải trình duyệt.
                    </li>
                    <li>
                      Chọn <strong>Cài đặt ứng dụng</strong> (hoặc{' '}
                      <strong>Thêm vào màn hình chính</strong>) để tạo biểu
                      tượng App <strong>Sao Mai</strong> chạy toàn màn hình.
                    </li>
                  </ol>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#1a252f]">
                    Địa chỉ mở trên điện thoại:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(currentUrl, setCopiedUrl)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a252f] hover:text-[#c5a059] cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép link</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="font-mono text-xs bg-slate-100 rounded-lg px-3 py-2 break-all text-slate-700">
                  {currentUrl}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <p className="font-bold text-[#1a252f]">
                  Cách 1: Xuất file .APK / .AAB lên Google Play bằng PWABuilder
                </p>
                <p className="text-slate-600">
                  Ứng dụng đã cấu hình đầy đủ{' '}
                  <code className="text-xs bg-slate-200 px-1 py-0.5 rounded">
                    manifest.webmanifest
                  </code>
                  , Service Worker ngoại tuyến, biểu tượng Android Maskable và{' '}
                  <code className="text-xs bg-slate-200 px-1 py-0.5 rounded">
                    assetlinks.json
                  </code>
                  .
                </p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-600">
                  <li>
                    Xuất bản (Deploy) web để lấy URL công khai (HTTPS).
                  </li>
                  <li>
                    Mở{' '}
                    <a
                      href="https://www.pwabuilder.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 font-bold underline inline-flex items-center gap-1"
                    >
                      pwabuilder.com
                      <ExternalLink className="w-3 h-3" />
                    </a>{' '}
                    và dán URL của bạn vào.
                  </li>
                  <li>
                    Chọn <strong>Package for Stores → Android</strong> để tải
                    ngay gói <strong>.APK</strong> và <strong>.AAB</strong> (đăng
                    CH Play).
                  </li>
                </ol>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#1a252f]">
                    Cách 2: Đóng gói bằng Capacitor &amp; Android Studio
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText(capacitorCmd, setCopiedCmd)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a252f] hover:text-[#c5a059] cursor-pointer shrink-0"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Chép lệnh</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-slate-600">
                  Đã tạo sẵn <code>capacitor.config.ts</code> (Package ID:{' '}
                  <code className="font-mono">
                    vn.nguyentansaomai.musicapp
                  </code>
                  ):
                </p>
                <pre className="bg-[#1a252f] text-amber-100 text-xs rounded-lg p-3 overflow-x-auto font-mono">
                  {capacitorCmd}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
