import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Search, History, ShieldCheck, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../api/client';
import AdminPageHeader from '../../components/admin/AdminPageHeader';

const CATEGORY_FILTERS = [
  { key: 'all', label: 'All Events' },
  { key: 'listing', label: 'Listings' },
  { key: 'document', label: 'Documents' },
  { key: 'account', label: 'Accounts' },
];

export default function VerificationHistory() {
  const [events, setEvents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await apiRequest('/admin/history');
        if (!active) return;
        setEvents(Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []);
      } catch {
        if (active) setEvents([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const query = searchTerm.trim().toLowerCase();
  const filteredEvents = events.filter((item) => {
    const evtText = `${item.event || ''} ${item.propertyTitle || ''}`.toLowerCase();
    if (category === 'listing' && !evtText.includes('listing') && !evtText.includes('verified') && !evtText.includes('inspection') && !evtText.includes('clarification') && !evtText.includes('availability')) {
      return false;
    }
    if (category === 'document' && !evtText.includes('document')) return false;
    if (category === 'account' && !evtText.includes('account') && !evtText.includes('role')) return false;

    if (!query) return true;
    const title = (item.propertyTitle || '').toLowerCase();
    const evt = (item.event || '').toLowerCase();
    const detail = (item.detail || '').toLowerCase();
    const verifier = (item.verifierName || '').toLowerCase();
    return title.includes(query) || evt.includes(query) || detail.includes(query) || verifier.includes(query);
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/07"
        eyebrow="Immutable Audit Trail"
        title="Verification"
        accent="History"
      >
        {CATEGORY_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setCategory(f.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              category === f.key
                ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-sm'
                : 'glass-panel text-[#A1ABA5] hover:text-[#F4F5F3]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </AdminPageHeader>

      <div className="glass-panel rounded-2xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7A857F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter audit log by property, event, verifier, or note..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#0B0E0D]/80 border border-white/12 rounded-xl text-sm text-[#F4F5F3] placeholder-[#7A857F] focus:border-white/30 focus:outline-none"
          />
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-12 text-center">
            <History className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
            <p className="text-sm font-medium text-[#F4F5F3]">No audit events found</p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {filteredEvents.map((item, idx) => {
              const timestamp = item.date || item.createdAt;
              const isPropertyLink = item.propertyId && item.propertyId.startsWith('prop-') || item.propertyId?.startsWith('listing-');
              return (
                <div
                  key={item.id || idx}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[#F4F5F3] truncate">
                          {item.propertyTitle || 'System Event'}
                        </p>
                        {isPropertyLink && (
                          <Link
                            to={`/property/${item.propertyId}`}
                            className="text-[#7A857F] hover:text-emerald-300 shrink-0"
                            title="Inspect property"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                      <p className="text-xs text-[#A1ABA5] mt-0.5">
                        <span className="text-emerald-300 font-medium">{item.event}</span>
                        {item.detail ? ` — ${item.detail}` : ''}
                        {item.verifierName ? ` · by ${item.verifierName}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#7A857F] whitespace-nowrap shrink-0 pl-11 sm:pl-0 tabular-nums">
                    {timestamp && !Number.isNaN(Date.parse(timestamp))
                      ? format(new Date(timestamp), 'MMM d, yyyy HH:mm')
                      : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
