import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';

const ICONS = {
  success: CheckCircle2,
  danger: AlertTriangle,
  warning: AlertTriangle,
  info: Info,
};

const ICON_TONES = {
  success: 'text-lc-success bg-[#E9F7EF]',
  danger: 'text-lc-danger bg-[#FDECEB]',
  warning: 'text-lc-warning bg-[#FEF6E6]',
  info: 'text-lc-orange-dark bg-lc-orange-soft',
};

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      className="fixed z-50 bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.tone] || Info;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              className="pointer-events-auto lc-glass-strong rounded-2xl p-3.5 flex items-start gap-3"
            >
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${ICON_TONES[toast.tone] || ICON_TONES.info}`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-lc-ink">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-lc-muted mt-0.5 leading-snug">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg text-lc-muted hover:text-lc-ink hover:bg-black/5"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
