import React from 'react';
import { CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

export default function DocumentTable({ documents }) {
  if (!documents || Object.keys(documents).length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm italic text-[#6E7872]">
        No document information available.
      </div>
    );
  }

  const docs = Array.isArray(documents)
    ? documents.map((document, index) => ({
      id: `${document.name}-${index}`,
      name: document.name,
      status: document.status || 'not_provided',
    }))
    : Object.entries(documents).map(([key, value]) => ({
      id: key,
      name: value.name || key,
      status: value.status || 'not_provided',
    }));

  const checkedCount = docs.filter((d) => d.status === 'reviewed' || d.status === 'verified').length;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0B0E0D]/70">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-5 py-3.5">
        <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          In-Person Paper Sighting Outcomes
        </h4>
        <span className="tabular-nums rounded-full border border-white/12 bg-white/5 px-3 py-1 text-xs font-semibold text-[#F4F5F3]">
          {checkedCount} of {docs.length} Sighted
        </span>
      </div>
      <table className="min-w-full divide-y divide-white/8">
        <tbody className="divide-y divide-white/8">
          {docs.map((doc) => {
            let statusEl;
            if (doc.status === 'reviewed' || doc.status === 'verified') {
              statusEl = (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Sighted &amp; Matched
                </span>
              );
            } else if (doc.status === 'pending') {
              statusEl = (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                  <Clock className="h-3.5 w-3.5" /> Awaiting Visit
                </span>
              );
            } else {
              statusEl = (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#A1ABA5]">
                  <XCircle className="h-3.5 w-3.5 text-[#6E7872]" /> Not Sighted
                </span>
              );
            }

            return (
              <tr key={doc.id} className="transition-colors hover:bg-white/[0.03]">
                <td className="px-5 py-3.5 text-sm font-medium text-[#F4F5F3]">
                  {doc.name}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right">
                  {statusEl}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex items-start gap-2 border-t border-white/10 bg-white/[0.02] px-5 py-3">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#6E7872]" />
        <p className="text-xs leading-relaxed text-[#A1ABA5]">
          Niwas never uploads, copies, or stores ownership papers. Original documents are sighted by a field verifier in person and only outcomes are recorded.
        </p>
      </div>
    </div>
  );
}
