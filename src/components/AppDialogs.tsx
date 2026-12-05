import React, {useEffect, useState} from 'react';
import {AlertCircle, CheckCircle2, X} from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface NumberPromptState {
  title: string;
  label: string;
  initialValue: number;
  onSubmit: (value: number) => void | Promise<void>;
}

interface AppDialogsProps {
  toast: ToastMessage | null;
  onDismissToast: () => void;
  confirmState: ConfirmState | null;
  onCloseConfirm: () => void;
  promptState: NumberPromptState | null;
  onClosePrompt: () => void;
}

export const AppDialogs: React.FC<AppDialogsProps> = ({
  toast,
  onDismissToast,
  confirmState,
  onCloseConfirm,
  promptState,
  onClosePrompt,
}) => {
  const [promptInput, setPromptInput] = useState('');
  const [promptError, setPromptError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (promptState) {
      setPromptInput(String(promptState.initialValue));
      setPromptError('');
    }
  }, [promptState]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismissToast, 4200);
    return () => clearTimeout(timer);
  }, [toast, onDismissToast]);

  const handleConfirm = async () => {
    if (!confirmState) return;
    setBusy(true);
    try {
      await confirmState.onConfirm();
      onCloseConfirm();
    } finally {
      setBusy(false);
    }
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptState) return;
    const parsed = parseInt(promptInput.trim(), 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      setPromptError('Vui lòng nhập một số hợp lệ (từ 0 trở lên)!');
      return;
    }
    setBusy(true);
    try {
      await promptState.onSubmit(parsed);
      onClosePrompt();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] w-[calc(100%-2rem)] max-w-md"
        >
          <div
            className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-xl border ${
              toast.type === 'error'
                ? 'bg-[#2c1517] text-red-100 border-red-500/40'
                : toast.type === 'success'
                ? 'bg-[#1a252f] text-amber-50 border-[#c5a059]/60'
                : 'bg-[#1a252f] text-white border-white/20'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#c5a059] shrink-0 mt-0.5" />
            )}
            <p className="flex-1 whitespace-pre-line leading-snug">
              {toast.text}
            </p>
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Đóng thông báo"
              className="p-1 text-white/70 hover:text-white rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <h3
              id="confirm-dialog-title"
              className="text-xl font-bold text-[#1a252f] mb-2"
            >
              {confirmState.title}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {confirmState.message}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={onCloseConfirm}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirm}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold text-white transition-colors cursor-pointer ${
                  confirmState.danger
                    ? 'bg-[#e74c3c] hover:bg-red-700'
                    : 'bg-[#1a252f] hover:bg-[#c5a059] hover:text-[#1a252f]'
                }`}
              >
                {busy ? 'Đang xử lý...' : confirmState.confirmLabel || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}

      {promptState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prompt-dialog-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <form
            onSubmit={handlePromptSubmit}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
          >
            <h3
              id="prompt-dialog-title"
              className="text-xl font-bold text-[#1a252f] mb-2"
            >
              {promptState.title}
            </h3>
            <label
              htmlFor="number-prompt-input"
              className="block text-sm font-semibold text-slate-700 mb-2"
            >
              {promptState.label}
            </label>
            <input
              id="number-prompt-input"
              type="number"
              min={0}
              value={promptInput}
              onChange={(e) => {
                setPromptInput(e.target.value);
                setPromptError('');
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-[#c5a059]"
              autoFocus
            />
            {promptError && (
              <p className="text-xs text-red-600 font-semibold mt-2">
                {promptError}
              </p>
            )}
            <div className="flex items-center justify-end gap-3 mt-5">
              <button
                type="button"
                disabled={busy}
                onClick={onClosePrompt}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#1a252f] text-[#c5a059] hover:bg-[#c5a059] hover:text-[#1a252f] text-sm font-bold transition-colors cursor-pointer"
              >
                {busy ? 'Đang lưu...' : 'Lưu lại'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
