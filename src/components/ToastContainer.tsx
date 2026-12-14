import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notificações do sistema"
      className="fixed top-16 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const iconWrapperClasses =
          toast.tone === 'error'
            ? 'bg-rose-500/10 ring-1 ring-rose-500/25 text-rose-600 dark:text-rose-400'
            : toast.tone === 'info'
              ? 'bg-amber-500/10 ring-1 ring-amber-500/25 text-amber-600 dark:text-amber-400'
              : 'bg-emerald-500/10 ring-1 ring-emerald-500/25 text-emerald-600 dark:text-emerald-400';

        const icon =
          toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          );

        const toneClasses =
          toast.tone === 'error'
            ? 'bg-white/95 dark:bg-[var(--surface-elevated)] border-rose-200/95 dark:border-rose-500/35 text-zinc-900 dark:text-zinc-100'
            : toast.tone === 'success'
              ? 'bg-white/95 dark:bg-[var(--surface-elevated)] border-emerald-200/95 dark:border-emerald-500/30 text-zinc-900 dark:text-zinc-100'
              : 'bg-white/95 dark:bg-[var(--surface-elevated)] border-zinc-200/95 dark:border-[var(--border-default)] text-zinc-900 dark:text-zinc-100';

        const closeButtonClasses =
          toast.tone === 'error'
            ? 'h-6 w-6 inline-flex items-center justify-center text-zinc-500 hover:text-rose-700 dark:text-zinc-400 dark:hover:text-rose-300 rounded-md hover:bg-rose-50 dark:hover:bg-rose-500/15 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-600 dark:focus-visible:outline-rose-400 transition-colors shrink-0'
            : toast.tone === 'success'
              ? 'h-6 w-6 inline-flex items-center justify-center text-zinc-500 hover:text-emerald-700 dark:text-zinc-400 dark:hover:text-emerald-300 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-500/15 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 transition-colors shrink-0'
              : 'h-6 w-6 inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-md hover:bg-zinc-100 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-600 dark:focus-visible:outline-zinc-300 transition-colors shrink-0';

        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            style={{ boxShadow: 'var(--shadow-popover)' }}
            className={`pointer-events-auto backdrop-blur-md flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs transition-all ${toneClasses}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${iconWrapperClasses}`}
              >
                {icon}
              </span>
              <span className="font-medium leading-snug">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fechar notificação"
              className={closeButtonClasses}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
