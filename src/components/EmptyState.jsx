import React from 'react';
import { Heart, Search } from 'lucide-react';

export default function EmptyState({ icon, title, description, actionLabel, actionText, onAction, action }) {
  const Icon = icon === 'Heart' ? Heart : typeof icon === 'function' ? icon : Search;
  const label = actionLabel || actionText;

  return (
    <div className="rounded-3xl border border-dashed border-white/15 bg-[#121715] px-6 py-16 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-[#A1ABA5]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-[#F4F5F3]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-[#A1ABA5]">{description}</p>

      {action ? (
        <div className="mt-6">{action}</div>
      ) : (
        label &&
        onAction && (
          <button
            type="button"
            onClick={onAction}
            className="mt-6 inline-flex items-center rounded-full bg-[#F4F5F3] px-5 py-2.5 text-sm font-semibold text-[#0B0E0D] shadow-sm transition-colors hover:bg-white"
          >
            {label}
          </button>
        )
      )}
    </div>
  );
}
