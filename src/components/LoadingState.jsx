import React from 'react';

export default function LoadingState({ count = 3 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-white/10 bg-[#121715]">
          <div className="aspect-[4/3] w-full bg-white/[0.06]" />
          <div className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="h-5 w-3/4 rounded-lg bg-white/[0.08]" />
              <div className="h-6 w-14 shrink-0 rounded-full bg-white/[0.08]" />
            </div>
            <div className="h-7 w-1/3 rounded-lg bg-white/[0.08]" />
            <div className="flex gap-3">
              <div className="h-4 w-14 rounded bg-white/[0.06]" />
              <div className="h-4 w-16 rounded bg-white/[0.06]" />
              <div className="h-4 w-20 rounded bg-white/[0.06]" />
            </div>
            <div className="space-y-2 border-t border-white/8 pt-3">
              <div className="h-5 w-36 rounded-full bg-white/[0.06]" />
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded bg-white/[0.06]" />
                <div className="h-5 w-16 rounded bg-white/[0.06]" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
