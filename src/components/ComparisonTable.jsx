import React from 'react';
import { Link } from 'react-router-dom';
import { X, Check } from 'lucide-react';
import { formatPrice, formatArea } from '../utils/formatters';
import { getFreshnessStatus } from '../utils/verification';

export default function ComparisonTable({ properties, onRemove }) {
  if (!properties || properties.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/12 bg-[#121715]">
      <table className="w-full min-w-max border-collapse text-left">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 w-48 border-b border-r border-white/10 bg-[#0F1412] p-4">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E7872]">Comparison</span>
            </th>
            {properties.map((p) => (
              <th key={p.id} className="relative min-w-[240px] border-b border-white/10 p-4 align-top">
                <button
                  type="button"
                  onClick={() => onRemove(p.id)}
                  className="absolute right-3 top-3 rounded-full p-1.5 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-red-400"
                  title="Remove from comparison"
                >
                  <X className="h-4 w-4" />
                </button>
                <Link to={`/property/${p.id}`} className="mt-4 block transition-opacity hover:opacity-85">
                  <img src={p.images?.[0]} alt={p.title} className="mb-3 h-32 w-full rounded-xl object-cover" />
                  <h3 className="max-w-[210px] truncate text-sm font-semibold text-[#F4F5F3]" title={p.title}>
                    {p.title}
                  </h3>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/8 text-sm">
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Price</td>
            {properties.map((p) => (
              <td key={p.id} className="font-display tabular-nums p-4 text-lg font-semibold text-white">
                {formatPrice(p.price, p.listingType)}
              </td>
            ))}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Type &amp; Size</td>
            {properties.map((p) => (
              <td key={p.id} className="p-4 text-[#F4F5F3]">
                {p.propertyType}{p.bedrooms ? ` · ${p.bedrooms} BHK` : ''} · {formatArea(p.area, p.propertyType)}
              </td>
            ))}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Location</td>
            {properties.map((p) => (
              <td key={p.id} className="p-4 text-[#F4F5F3]">
                {p.locality}, {p.city}
              </td>
            ))}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Trust Score</td>
            {properties.map((p) => {
              const score = p.trustScore?.total || 0;
              let scoreColor = 'text-red-400';
              if (score >= 80) scoreColor = 'text-emerald-300';
              else if (score >= 60) scoreColor = 'text-teal-300';
              else if (score >= 40) scoreColor = 'text-amber-300';

              return (
                <td key={p.id} className={`font-display tabular-nums p-4 text-lg font-bold ${scoreColor}`}>
                  {score}/100
                </td>
              );
            })}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Verification</td>
            {properties.map((p) => {
              const freshness = p.lastVerifiedAt ? getFreshnessStatus(p.lastVerifiedAt) : null;
              return (
                <td key={p.id} className="p-4">
                  {freshness ? (
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${freshness.bgColor} ${freshness.color}`}>
                      <Check className="h-3 w-3" /> {freshness.label}
                    </span>
                  ) : (
                    <span className="text-xs text-[#6E7872]">Not recently verified</span>
                  )}
                </td>
              );
            })}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Documents Checked</td>
            {properties.map((p) => {
              const { checked = 0, total = 0 } = p.verification?.documentsReviewed || {};
              return (
                <td key={p.id} className="tabular-nums p-4 text-[#F4F5F3]">
                  {checked} of {total}
                </td>
              );
            })}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Availability</td>
            {properties.map((p) => (
              <td key={p.id} className="p-4 capitalize text-[#F4F5F3]">
                {p.availabilityStatus}
              </td>
            ))}
          </tr>
          <tr>
            <td className="sticky left-0 z-10 border-r border-white/10 bg-[#0F1412] p-4 font-semibold text-[#A1ABA5]">Amenities</td>
            {properties.map((p) => (
              <td key={p.id} className="max-w-[260px] p-4 text-xs leading-relaxed text-[#A1ABA5]">
                {p.amenities?.join(', ') || 'Not listed'}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
