import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export default function Toast() {
  const { toasts, removeToast } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[110] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((toast) => {
        let Icon = Info;
        let border = 'border-l-white';
        let iconColor = 'text-[#F4F5F3]';

        if (toast.type === 'success') {
          Icon = CheckCircle;
          border = 'border-l-emerald-400';
          iconColor = 'text-emerald-400';
        } else if (toast.type === 'error') {
          Icon = AlertCircle;
          border = 'border-l-red-400';
          iconColor = 'text-red-400';
        } else if (toast.type === 'warning') {
          Icon = AlertCircle;
          border = 'border-l-amber-400';
          iconColor = 'text-amber-400';
        }

        return (
          <div
            key={toast.id}
            className={`animate-fade-in flex items-start rounded-2xl border border-white/15 border-l-4 ${border} bg-[#141A17]/95 p-4 text-[#F4F5F3] shadow-2xl backdrop-blur-xl`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-[#F4F5F3]">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="ml-3 shrink-0 rounded-full p-1 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
