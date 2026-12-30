import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'error';
  text: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border bg-[#1F1F1F] text-[#F5F0E8] ${
            toast.tone === 'error'
              ? 'border-[#F27C7C]'
              : toast.tone === 'success'
                ? 'border-[#D9E86C]'
                : 'border-[#3E3E3E]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.tone === 'error' ? (
              <WarningCircle size={18} className="text-[#F27C7C] shrink-0" />
            ) : (
              <CheckCircle size={18} className="text-[#D9E86C] shrink-0" />
            )}
            <span className="body-6 truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-[#969188] hover:text-[#F5F0E8] cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
