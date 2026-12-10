import React from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  onClose,
  title,
  message,
  confirmText = 'Confirm',
  variant,
  type,
}) {
  if (!isOpen) return null;

  const handleClose = onCancel || onClose;
  const isDestructive = variant === 'destructive' || type === 'danger';

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-fade-in relative w-full max-w-md rounded-3xl border border-white/15 bg-[#121715] p-6 text-[#F4F5F3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close dialog"
          className="absolute right-4 top-4 rounded-full p-2 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${isDestructive ? 'border-red-400/25 bg-red-500/15 text-red-400' : 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'}`}>
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#A1ABA5]">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#F4F5F3] transition-colors hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors ${
              isDestructive ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-[#F4F5F3] text-[#0B0E0D] hover:bg-white'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
