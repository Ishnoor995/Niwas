import React from 'react';
import { trustScoreCategories } from '../utils/trustScore';

export default function TrustScoreBreakdown({ breakdown }) {
  if (!breakdown) return null;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0B0E0D]/70 p-5">
      <div className="space-y-4">
        {trustScoreCategories.map((category) => {
          const earned = breakdown[category.key] || 0;
          const max = category.maxPoints;
          const percentage = Math.max(0, Math.min(100, Math.round((earned / max) * 100)));

          let barColor = 'bg-red-400';
          if (percentage >= 80) barColor = 'bg-emerald-400';
          else if (percentage >= 50) barColor = 'bg-teal-400';
          else if (percentage >= 30) barColor = 'bg-amber-400';

          return (
            <div key={category.key}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-[#F4F5F3]">{category.label}</span>
                <span className="tabular-nums text-xs font-bold text-white">
                  {earned} <span className="font-normal text-[#6E7872]">/ {max}</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full ${barColor} transition-all duration-500`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-[#A1ABA5]">{category.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
