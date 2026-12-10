import React from 'react';
import { Check, AlertTriangle, X } from 'lucide-react';
import { format } from 'date-fns';
import { getFreshnessStatus } from '../utils/verification';

export default function VerificationTimeline({ history = [] }) {
  if (!history || history.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm italic text-[#6E7872]">
        No verification history available.
      </div>
    );
  }

  return (
    <div className="flow-root">
      <ul className="-mb-6">
        {history.map((event, eventIdx) => {
          const freshness = event.date ? getFreshnessStatus(event.date) : null;
          let dotColor = 'bg-amber-400 text-[#0B0E0D]';
          let Icon = AlertTriangle;

          if (event.status === 'verified' || event.status === 'success' || event.status === 'reviewed') {
            dotColor = 'bg-emerald-400 text-[#0B0E0D]';
            Icon = Check;
          } else if (event.status === 'failed' || event.status === 'rejected') {
            dotColor = 'bg-red-400 text-[#0B0E0D]';
            Icon = X;
          } else if (!event.status) {
            dotColor = 'bg-teal-400 text-[#0B0E0D]';
            Icon = Check;
          }

          return (
            <li key={event.id || eventIdx}>
              <div className="relative pb-6">
                {eventIdx !== history.length - 1 ? (
                  <span className="absolute left-3.5 top-4 -ml-px h-full w-px bg-white/12" aria-hidden="true" />
                ) : null}
                <div className="relative flex items-start gap-3.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-4 ring-[#121715] ${dotColor}`}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={2.5} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 pt-0.5 sm:flex-row sm:items-start sm:gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#F4F5F3]">{event.title || event.event}</p>
                      {event.detail && (
                        <p className="mt-0.5 text-xs leading-relaxed text-[#A1ABA5]">{event.detail}</p>
                      )}
                      {freshness && (
                        <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${freshness.bgColor} ${freshness.color}`}>
                          {freshness.label}
                        </span>
                      )}
                    </div>
                    <div className="tabular-nums shrink-0 text-xs font-medium text-[#6E7872]">
                      {event.date ? format(new Date(event.date), 'MMM d, yyyy') : 'Date N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
