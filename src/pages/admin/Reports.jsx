import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Flag, ChevronDown, ChevronUp, ExternalLink, ShieldAlert, Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import AdminPageHeader from '../../components/admin/AdminPageHeader';

const STATUS_FILTERS = [
  { key: 'all', label: 'All Reports' },
  { key: 'pending', label: 'Pending' },
  { key: 'investigating', label: 'Investigating' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'dismissed', label: 'Dismissed' },
];

function getReportBadge(status) {
  switch (status) {
    case 'investigating':
      return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
    case 'confirmed':
      return 'bg-red-500/15 text-red-300 border-red-400/30';
    case 'dismissed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    default:
      return 'bg-white/5 text-[#A1ABA5] border-white/10';
  }
}

export default function Reports() {
  const { addToast } = useApp();
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await apiRequest('/admin/reports');
        if (!active) return;
        const raw = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        const normalized = raw.map((r) => ({
          ...r,
          userName: r.userName || r.reporterName || 'Community Member',
          detail: r.detail || r.details || '',
          date: r.date || r.createdAt || null,
        }));
        setReports(normalized);
        if (normalized.length > 0) setExpandedId(normalized[0].id);
      } catch (err) {
        if (active) addToast(err.message || 'Failed to load reports', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [addToast]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await apiRequest(`/admin/reports/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setReports((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      );
      addToast(`Report marked as ${newStatus}`);
    } catch (err) {
      addToast(err.message || 'Failed to update report', 'error');
    }
  };

  const query = searchTerm.trim().toLowerCase();
  const filteredReports = reports.filter((r) => {
    if (filter !== 'all' && (r.status || 'pending') !== filter) return false;
    if (!query) return true;
    return (
      (r.propertyTitle || '').toLowerCase().includes(query) ||
      (r.reason || '').toLowerCase().includes(query) ||
      (r.userName || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/04"
        eyebrow="Community Safety"
        title="User"
        accent="Reports"
      >
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              filter === f.key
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
            placeholder="Filter reports by property title, reason, or reporter..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#0B0E0D]/80 border border-white/12 rounded-xl text-sm text-[#F4F5F3] placeholder-[#7A857F] focus:border-white/30 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-24 glass-panel rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <ShieldAlert className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#F4F5F3]">No matching reports</p>
          <p className="text-xs text-[#7A857F] mt-1">
            Community accuracy flags and discrepancy reports will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const isExpanded = expandedId === report.id;
            return (
              <div
                key={report.id}
                className="bg-[#121715] border border-white/10 rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : report.id)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-400/25 text-red-300 flex items-center justify-center shrink-0">
                      <Flag className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F5F3] truncate">
                        {report.propertyTitle || `Property #${report.propertyId}`}
                      </p>
                      <p className="text-xs text-[#A1ABA5] mt-0.5">
                        {report.reason} • Reported by {report.userName} •{' '}
                        {report.date ? format(new Date(report.date), 'MMM d, yyyy') : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${getReportBadge(
                        report.status
                      )}`}
                    >
                      {report.status || 'pending'}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#A1ABA5]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#A1ABA5]" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-white/10 p-5 bg-[#0F1412]/60 space-y-4">
                    <div className="p-4 rounded-xl bg-[#0B0E0D] border border-white/10">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A857F] mb-1.5">
                        Reporter Details
                      </p>
                      <p className="text-sm text-[#F4F5F3] leading-relaxed">
                        {report.detail || 'No additional explanation provided.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link
                        to={`/property/${report.propertyId}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-white/5 text-xs font-medium text-[#F4F5F3] hover:bg-white/10"
                      >
                        Inspect Listing
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(report.id, 'investigating')}
                          className="px-4 py-2 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 hover:bg-amber-500/25 text-xs font-medium cursor-pointer"
                        >
                          Investigating
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(report.id, 'confirmed')}
                          className="px-4 py-2 rounded-full bg-red-500/15 text-red-300 border border-red-400/30 hover:bg-red-500/25 text-xs font-medium cursor-pointer"
                        >
                          Confirm Violation
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(report.id, 'dismissed')}
                          className="px-4 py-2 rounded-full bg-[#F4F5F3] text-[#0B0E0D] hover:bg-white text-xs font-semibold cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
