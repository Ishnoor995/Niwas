import React from 'react';
import { getTrustScoreLabel, getTrustScoreColor } from '../utils/trustScore';

export default function TrustScore({ score = 0, size = 'md' }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const label = getTrustScoreLabel(safeScore);
  const colorClass = getTrustScoreColor(safeScore);

  const sizeMap = {
    sm: { svg: 48, stroke: 4, text: 'text-sm' },
    md: { svg: 78, stroke: 6, text: 'text-xl' },
    lg: { svg: 108, stroke: 7, text: 'text-3xl' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;
  const radius = (currentSize.svg - currentSize.stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (safeScore / 100) * circumference;

  let strokeColor = '#F87171';
  if (safeScore >= 80) strokeColor = '#34D399';
  else if (safeScore >= 60) strokeColor = '#2DD4BF';
  else if (safeScore >= 40) strokeColor = '#FBBF24';

  return (
    <div className="flex flex-col items-center justify-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: currentSize.svg, height: currentSize.svg }}
      >
        <svg
          className="h-full w-full -rotate-90 transform"
          style={{ filter: `drop-shadow(0 0 12px ${strokeColor}55)` }}
          viewBox={`0 0 ${currentSize.svg} ${currentSize.svg}`}
        >
          <circle
            cx={currentSize.svg / 2}
            cy={currentSize.svg / 2}
            r={radius}
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth={currentSize.stroke}
            fill="transparent"
          />
          <circle
            cx={currentSize.svg / 2}
            cy={currentSize.svg / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={currentSize.stroke}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-display tabular-nums font-semibold tracking-tight text-white ${currentSize.text}`}>
            {safeScore}
          </span>
        </div>
      </div>
      <div className={`mt-1.5 font-semibold ${colorClass} ${size === 'sm' ? 'text-[11px]' : 'text-xs'}`}>
        {label}
      </div>
    </div>
  );
}
