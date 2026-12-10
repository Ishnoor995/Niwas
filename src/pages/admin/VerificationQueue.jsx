import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  XCircle,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
  Check,
  X,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { formatPrice } from '../../utils/formatters';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { LISTING_THUMB_FALLBACK, handleListingImageError } from '../../utils/uiEffects';

const CHECK_LABELS = [
  { key: 'propertyExists', label: 'Property Exists & Physical Match' },
  { key: 'locationVerified', label: 'Geolocation & Address Accuracy' },
  { key: 'availabilityVerified', label: 'Current Availability Confirmed' },
  { key: 'ownerVerified', label: 'Owner / Broker Identity Verified' },
  { key: 'photosVerified', label: 'Authentic Recent Photographs' },
];

function StatusButton({ active, status, label, onClick }) {
  const styles = {
    verified: active
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
      : 'bg-[#0B0E0D] text-[#7A857F] border-white/10 hover:text-[#F4F5F3]',
    pending: active
      ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
      : 'bg-[#0B0E0D] text-[#7A857F] border-white/10 hover:text-[#F4F5F3]',
    failed: active
      ? 'bg-red-500/20 text-red-300 border-red-400/50'
      : 'bg-[#0B0E0D] text-[#7A857F] border-white/10 hover:text-[#F4F5F3]',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${styles[status]}`}
    >
      {label}
    </button>
  );
}

export default function VerificationQueue() {
  const { addToast, refreshProperties } = useApp();
  const [viewMode, setViewMode] = useState('pending');
  const [properties, setProperties] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [auditNotes, setAuditNotes] = useState({});
  const [clarifyOpenId, setClarifyOpenId] = useState(null);
  const [clarifyNote, setClarifyNote] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const query = viewMode === 'pending' ? '?status=pending' : '';
        const data = await apiRequest(`/admin/properties${query}`);
        if (!active) return;
        const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        if (viewMode === 'all') {
          items.sort((a, b) => (a.trustScore?.total ?? 0) - (b.trustScore?.total ?? 0));
        }
        setProperties(items);
        setExpandedId(items.length > 0 ? items[0].id : null);
      } catch (err) {
        if (active) addToast(err.message || 'Failed to load verification queue', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [viewMode, addToast]);

  const handleStatusChange = async (propertyId, checkKey, newStatus) => {
    const note = (auditNotes[propertyId] || '').trim();
    try {
      const updated = await apiRequest(
        `/admin/properties/${encodeURIComponent(propertyId)}/verification`,
        {
          method: 'PATCH',
          body: JSON.stringify({ check: checkKey, status: newStatus, ...(note ? { notes: note } : {}) }),
        }
      );
      setProperties((prev) =>
        prev.map((item) =>
          item.id === propertyId
            ? updated?.property || {
                ...item,
                verification: {
                  ...item.verification,
                  [checkKey]: { ...(item.verification?.[checkKey] || {}), status: newStatus },
                },
              }
            : item
        )
      );
      addToast('Verification check updated');
    } catch (err) {
      addToast(err.message || 'Unable to update check', 'error');
    }
  };

  const handleClarificationSubmit = async (propertyId) => {
    try {
      const updated = await apiRequest(
        `/admin/properties/${encodeURIComponent(propertyId)}/request-info`,
        {
          method: 'POST',
          body: JSON.stringify({ note: clarifyNote }),
        }
      );
      if (updated?.property) {
        setProperties((prev) => prev.map((p) => (p.id === propertyId ? updated.property : p)));
      }
      setClarifyOpenId(null);
      setClarifyNote('');
      addToast('Clarification request logged in verification trail.');
    } catch (err) {
      addToast(err.message || 'Failed to request clarification', 'error');
    }
  };

  const handleAction = async (propertyId, action) => {
    if (action === 'request-info') {
      setClarifyOpenId((prev) => (prev === propertyId ? null : propertyId));
      return;
    }

    const nextStatus = action === 'approve' ? 'published' : 'rejected';
    try {
      const updated = await apiRequest(`/admin/properties/${encodeURIComponent(propertyId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (viewMode === 'pending') {
        setProperties((prev) => prev.filter((item) => item.id !== propertyId));
      } else {
        setProperties((prev) =>
          prev.map((item) => (item.id === propertyId ? updated?.property || { ...item, status: nextStatus } : item))
        );
      }
      addToast(
        nextStatus === 'published' ? 'Listing approved and published' : 'Listing rejected',
        nextStatus === 'published' ? 'success' : 'info'
      );
      refreshProperties?.();
    } catch (err) {
      addToast(err.message || 'Action failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/02"
        eyebrow="Manual Field & Legal Audit"
        title="Verification"
        accent="Queue"
      >
        <button
          type="button"
          onClick={() => setViewMode('pending')}
          className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'pending'
              ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-sm'
              : 'glass-panel text-[#A1ABA5] hover:text-white'
          }`}
        >
          Pending Queue
        </button>
        <button
          type="button"
          onClick={() => setViewMode('all')}
          className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'all'
              ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-sm'
              : 'glass-panel text-[#A1ABA5] hover:text-white'
          }`}
        >
          All Listings Re-audit
        </button>
      </AdminPageHeader>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 glass-panel rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : properties.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto mb-3" />
          <p className="text-base font-medium text-[#F4F5F3]">Verification queue is clear</p>
          <p className="text-sm text-[#7A857F] mt-1">
            All pending property submissions have been audited. Switch to &ldquo;All Listings Re-audit&rdquo; to inspect live homes.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {properties.map((property) => {
            const isExpanded = expandedId === property.id;
            const docsCount = property.verification?.documentsReviewed?.items?.length || 0;
            const docsChecked = property.verification?.documentsReviewed?.checked || 0;

            return (
              <div
                key={property.id}
                className="glass-panel rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : property.id)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={property.images?.[0] || LISTING_THUMB_FALLBACK}
                      onError={handleListingImageError}
                      alt={property.title}
                      className="w-14 h-14 rounded-xl object-cover bg-[#121715] border border-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="text-base font-medium text-[#F4F5F3] truncate">
                        {property.title}
                      </h2>
                      <p className="text-xs text-[#A1ABA5] mt-0.5">
                        {property.city} · {formatPrice(property.price || 0, property.listingType)} ·{' '}
                        {property.owner?.name || 'Unknown'} · Trust{' '}
                        <span className="font-semibold text-white">{property.trustScore?.total ?? 0}/100</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 capitalize ${
                        property.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                          : property.status === 'rejected'
                            ? 'bg-red-500/15 text-red-300 border-red-400/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {property.status || 'pending'}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#A1ABA5]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#A1ABA5]" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-white/10 p-5 bg-[#0F1412]/60 space-y-5">
                    {/* Property & Owner Context */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#0B0E0D] border border-white/10">
                        <p className="text-[#7A857F] uppercase tracking-wider text-[10px]">Address &amp; Type</p>
                        <p className="mt-1 text-[#F4F5F3] font-medium">
                          {property.locality}, {property.city} · {property.propertyType}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#0B0E0D] border border-white/10">
                        <p className="text-[#7A857F] uppercase tracking-wider text-[10px]">Lister Contact</p>
                        <p className="mt-1 text-[#F4F5F3] font-medium">
                          {property.owner?.name || 'Owner'} ({property.owner?.type || 'Owner'})
                        </p>
                        <p className="text-[#A1ABA5]">{property.owner?.phone || 'No phone'}</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#0B0E0D] border border-white/10 flex items-center justify-between">
                        <div>
                          <p className="text-[#7A857F] uppercase tracking-wider text-[10px]">Paper Sightings</p>
                          <p className="mt-1 text-[#F4F5F3] font-medium inline-flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-emerald-300" />
                            {docsChecked}/{docsCount} sighted in person
                          </p>
                        </div>
                        <Link
                          to={`/property/${property.id}`}
                          className="p-2 rounded-full border border-white/12 bg-white/5 text-[#F4F5F3] hover:bg-white/10"
                          title="Inspect public page"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Optional Verifier Note */}
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.18em] text-[#A1ABA5] mb-1.5">
                        Field Audit Note (saved when updating checks below)
                      </label>
                      <input
                        type="text"
                        value={auditNotes[property.id] || ''}
                        onChange={(e) =>
                          setAuditNotes((prev) => ({ ...prev, [property.id]: e.target.value }))
                        }
                        placeholder="e.g. Verified physical signboard & GPS lock within 10m..."
                        className="w-full px-3.5 py-2 rounded-xl bg-[#0B0E0D] border border-white/12 text-xs text-[#F4F5F3] placeholder-[#7A857F] focus:border-white/30 focus:outline-none"
                      />
                    </div>

                    {/* 5 Check Matrix */}
                    <div className="space-y-2.5">
                      {CHECK_LABELS.map(({ key, label }) => {
                        const checkObj = property.verification?.[key] || {};
                        const current = checkObj.status || 'pending';
                        return (
                          <div
                            key={key}
                            className="p-3.5 rounded-xl bg-[#0B0E0D] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2.5">
                                {current === 'verified' ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : current === 'failed' ? (
                                  <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                                ) : (
                                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                                )}
                                <span className="text-sm text-[#F4F5F3]">{label}</span>
                              </div>
                              {checkObj.notes && (
                                <p className="mt-1 pl-6 text-[11px] text-[#A1ABA5]">
                                  Note: {checkObj.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <StatusButton
                                status="verified"
                                label="Verify"
                                active={current === 'verified'}
                                onClick={() => handleStatusChange(property.id, key, 'verified')}
                              />
                              <StatusButton
                                status="pending"
                                label="Pending"
                                active={current === 'pending'}
                                onClick={() => handleStatusChange(property.id, key, 'pending')}
                              />
                              <StatusButton
                                status="failed"
                                label="Fail"
                                active={current === 'failed'}
                                onClick={() => handleStatusChange(property.id, key, 'failed')}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {clarifyOpenId === property.id && (
                      <div className="p-4 rounded-xl bg-[#0B0E0D] border border-amber-400/25 space-y-3">
                        <p className="text-xs font-medium text-amber-200">
                          Send Clarification Note to Verification Log
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={clarifyNote}
                            onChange={(e) => setClarifyNote(e.target.value)}
                            placeholder="Specify missing paperwork, coordinates, or photo check needed..."
                            className="flex-1 px-3.5 py-2 rounded-xl bg-[#121715] border border-white/12 text-xs text-[#F4F5F3] placeholder-[#7A857F] focus:border-white/30 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleClarificationSubmit(property.id)}
                            className="px-4 py-2 rounded-full bg-amber-400 text-[#0B0E0D] text-xs font-semibold hover:bg-amber-300 cursor-pointer"
                          >
                            Log Request
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => handleAction(property.id, 'request-info')}
                        className="px-4 py-2 rounded-full border border-white/15 bg-white/5 text-xs font-medium text-[#F4F5F3] hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        Request Info
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(property.id, 'reject')}
                        className="px-4 py-2 rounded-full bg-red-500/15 text-red-300 border border-red-400/30 hover:bg-red-500/25 text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject Listing
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(property.id, 'approve')}
                        className="px-5 py-2 rounded-full bg-[#F4F5F3] text-[#0B0E0D] hover:bg-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve &amp; Publish
                      </button>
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
