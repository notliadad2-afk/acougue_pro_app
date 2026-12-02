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
      className="fixed top-16 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'error' ? (
            <AlertCircle
              className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0"
              aria-hidden="true"
            />
          ) : toast.tone === 'info' ? (
            <Info
              className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
          );

        const toneClasses =
          toast.tone === 'error'
            ? 'bg-rose-50/95 dark:bg-rose-950/90 border-rose-300/90 dark:border-rose-700/80 text-rose-950 dark:text-rose-50'
            : toast.tone === 'success'
              ? 'bg-emerald-50/95 dark:bg-emerald-950/90 border-emerald-300/90 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-50'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/90 text-slate-800 dark:text-slate-100';

        const closeButtonClasses =
          toast.tone === 'error'
            ? 'p-1 text-rose-700/80 hover:text-rose-950 dark:text-rose-300/80 dark:hover:text-rose-50 rounded-md hover:bg-rose-100/80 dark:hover:bg-rose-900/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-700 dark:focus-visible:outline-rose-300 transition-colors shrink-0'
            : toast.tone === 'success'
              ? 'p-1 text-emerald-700/80 hover:text-emerald-950 dark:text-emerald-300/80 dark:hover:text-emerald-50 rounded-md hover:bg-emerald-100/80 dark:hover:bg-emerald-900/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-300 transition-colors shrink-0'
              : 'p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-600 dark:focus-visible:outline-slate-300 transition-colors shrink-0';

        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            style={{ boxShadow: 'var(--shadow-popover)' }}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs transition-all ${toneClasses}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {icon}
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
