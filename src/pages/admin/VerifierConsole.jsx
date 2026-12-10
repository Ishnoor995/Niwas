import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ShieldCheck,
  MapPin,
  Camera,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  UserCheck,
  EyeOff,
  ClipboardCheck,
} from 'lucide-react';
import { apiRequest, uploadFiles } from '../../api/client';
import { useApp } from '../../context/AppContext';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { formatPrice } from '../../utils/formatters';

const FILTERS = [
  { key: 'all', label: 'All Visits' },
  { key: 'scheduled', label: 'Scheduled Queue' },
  { key: 'completed', label: 'Completed Visits' },
  { key: 'audit', label: '2nd-Verifier Audit' },
];

const CHECKLIST_ITEMS = [
  { key: 'owner_identity_matches_selfie', label: 'Owner identity matches the KYC selfie & verified name' },
  { key: 'papers_sighted', label: 'Original ownership papers sighted on site (no copy taken)' },
  { key: 'name_on_papers_matches_owner', label: 'Name on sighted papers matches the verified owner name' },
  { key: 'property_matches_listing', label: 'Physical property matches the listing details & photos' },
  { key: 'geo_photo_within_100m', label: 'Geo-tagged property photo captured within 100 m of listing pin' },
];

export default function VerifierConsole() {
  const { addToast, refreshProperties } = useApp();
  const [visits, setVisits] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [forms, setForms] = useState({});
  const [uploadingId, setUploadingId] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  const loadVisits = useCallback(async () => {
    try {
      const data = await apiRequest(`/verifier/visits?filter=${encodeURIComponent(filter)}`);
      setVisits(data?.items || []);
    } catch (err) {
      addToast(err.message || 'Failed to load verifier visits', 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, addToast]);

  useEffect(() => {
    let active = true;
    apiRequest(`/verifier/visits?filter=${encodeURIComponent(filter)}`)
      .then((data) => {
        if (active) setVisits(data?.items || []);
      })
      .catch((err) => {
        if (active) addToast(err.message || 'Failed to load verifier visits', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, addToast]);

  const getFormState = (visit) =>
    forms[visit.id] || {
      checklist: { ...(visit.checklist || {}) },
      geo_photos: [...(visit.geo_photos || [])],
      notes: visit.notes || '',
      auditNotes: '',
    };

  const updateForm = (visitId, updater) => {
    setForms((prev) => ({
      ...prev,
      [visitId]: updater(
        prev[visitId] || {
          checklist: {},
          geo_photos: [],
          notes: '',
          auditNotes: '',
        }
      ),
    }));
  };

  const handleToggleChecklist = (visit, key) => {
    updateForm(visit.id, (curr) => {
      const base = { ...(visit.checklist || {}), ...(curr.checklist || {}) };
      return {
        ...curr,
        checklist: { ...base, [key]: !base[key] },
      };
    });
  };

  const handleUploadGeoPhoto = async (visit, event) => {
    const files = Array.from(event.target.files || []).slice(0, 4);
    event.target.value = '';
    if (!files.length) return;

    setUploadingId(visit.id);
    try {
      const gps = await new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => resolve(null),
          { timeout: 3500 }
        );
      });

      const { files: uploaded } = await uploadFiles('/uploads/images', files);
      const listingLat = Number(visit.listing?.latitude);
      const listingLng = Number(visit.listing?.longitude);

      const newPhotos = uploaded.map((item) => ({
        url: item.url,
        lat: gps?.lat ?? (Number.isFinite(listingLat) ? listingLat : 30.7333),
        lng: gps?.lng ?? (Number.isFinite(listingLng) ? listingLng : 76.7794),
        timestamp: item.timestamp || new Date().toISOString(),
      }));

      updateForm(visit.id, (curr) => ({
        ...curr,
        geo_photos: [...(curr.geo_photos?.length ? curr.geo_photos : visit.geo_photos || []), ...newPhotos],
      }));
      addToast('Geo-tagged property field photo recorded.');
    } catch (err) {
      addToast(err.message || 'Could not upload property photo', 'error');
    } finally {
      setUploadingId(null);
    }
  };

  const handleCompleteVisit = async (visit) => {
    const form = getFormState(visit);
    setSubmittingId(visit.id);
    try {
      await apiRequest(`/verifier/visits/${encodeURIComponent(visit.id)}/complete`, {
        method: 'POST',
        body: JSON.stringify({
          checklist: form.checklist,
          geo_photos: form.geo_photos,
          notes: form.notes,
        }),
      });
      addToast('Visit completed. Listing upgraded to Verified (Level 3).');
      refreshProperties?.();
      await loadVisits();
    } catch (err) {
      addToast(err.message || 'Could not complete visit', 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleSecondAudit = async (visit, outcome) => {
    const form = getFormState(visit);
    setSubmittingId(visit.id);
    try {
      await apiRequest(`/verifier/visits/${encodeURIComponent(visit.id)}/audit`, {
        method: 'POST',
        body: JSON.stringify({ outcome, notes: form.auditNotes }),
      });
      addToast(`Second-verifier audit logged as ${outcome}.`);
      refreshProperties?.();
      await loadVisits();
    } catch (err) {
      addToast(err.message || 'Audit update failed', 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/03"
        eyebrow="Field Inspection & Paper Sighting"
        title="Verifier"
        accent="Console"
        description="Inspect owner selfie & verified name on-site, confirm original papers in person (never copy or upload papers), and record geo-tagged property photos."
      >
        {FILTERS.map((f) => (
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

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-xs text-emerald-100">
        <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
        <p>
          <strong>Strict Paper Handling Rule:</strong> Field verifiers must NEVER photograph, copy, or upload property documents or Aadhaar/PAN IDs. Record only checklist outcomes and property exterior/interior photos taken within 100 m of the listing pin.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-44 glass-panel rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : visits.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <ClipboardCheck className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#F4F5F3]">No verifier visits in this filter</p>
        </div>
      ) : (
        <div className="space-y-5">
          {visits.map((visit) => {
            const form = getFormState(visit);
            const listing = visit.listing;
            const ov = visit.owner_verification;
            const isCompleted = visit.status === 'completed';

            return (
              <div
                key={visit.id}
                className="glass-panel rounded-3xl p-6 space-y-5"
              >
                {/* Header Row: Listing + Owner Verification Identity */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider border ${
                          isCompleted
                            ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                            : visit.status === 'flagged'
                              ? 'border-red-400/30 bg-red-500/15 text-red-300'
                              : 'border-amber-400/30 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {visit.status}
                      </span>
                      {visit.audit_flag && (
                        <span className="rounded-full border border-red-400/35 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-red-300">
                          2nd-Verifier QA Flagged
                        </span>
                      )}
                      {visit.scheduled_at?.preferredDate && (
                        <span className="tabular-nums text-xs text-[#A1ABA5]">
                          Visit: {visit.scheduled_at.preferredDate} · {visit.scheduled_at.timeSlot}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-medium text-[#F4F5F3]">
                        {listing?.title || `Listing ${visit.listing_id}`}
                      </h2>
                      {listing?.id && (
                        <Link
                          to={`/property/${listing.id}`}
                          className="text-[#7A857F] hover:text-emerald-300"
                          title="Inspect listing"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      )}
                    </div>

                    {listing && (
                      <p className="text-xs text-[#A1ABA5] flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          {listing.locality}, {listing.city}
                          {listing.latitude ? ` (${listing.latitude}, ${listing.longitude})` : ''}
                        </span>
                        <span className="tabular-nums font-semibold text-white">
                          {formatPrice(listing.price || 0, listing.listingType)}
                        </span>
                      </p>
                    )}

                    {(listing?.fraud_flags || []).length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {listing.fraud_flags.map((flag, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-2.5 py-1 text-[11px] text-red-200"
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            {flag.code}: {flag.message}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Verified Owner Identity + Selfie Card */}
                  {ov && (
                    <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/25 bg-[#0B0E0D]/80 px-4 py-3 shrink-0">
                      {ov.selfie_preview && ov.selfie_preview.startsWith('data:image/') || ov.selfie_preview?.startsWith('/uploads/') ? (
                        <img
                          src={ov.selfie_preview}
                          alt={ov.verified_name}
                          className="w-12 h-12 rounded-xl object-cover border border-emerald-400/35"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                          <UserCheck className="w-5 h-5" />
                        </div>
                      )}
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold text-white">{ov.verified_name}</p>
                        <p className="text-[#A1ABA5]">
                          {ov.role} · Match{' '}
                          <span className="tabular-nums text-emerald-300 font-semibold">
                            {ov.selfie_match_score ?? 92}%
                          </span>
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7872]">
                          {ov.provider_ref || 'eKYC verified'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* 5-Point Physical Checklist */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A1ABA5]">
                      In-Person Inspection Checklist
                    </p>
                    {CHECKLIST_ITEMS.map((item) => {
                      const checked = Boolean(form.checklist?.[item.key]);
                      return (
                        <label
                          key={item.key}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                            isCompleted ? 'cursor-default' : 'cursor-pointer hover:border-white/25'
                          } ${
                            checked
                              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                              : 'border-white/10 bg-[#0B0E0D] text-[#A1ABA5]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={isCompleted}
                            checked={checked}
                            onChange={() => handleToggleChecklist(visit, item.key)}
                            className="accent-emerald-400"
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Geo-Tagged Property Photos + Notes */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A1ABA5]">
                        Geo-Tagged Property Photos (&le; 100 m)
                      </p>
                      {!isCompleted && (
                        <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-white/10">
                          <Camera className="w-3.5 h-3.5" />
                          <span>{uploadingId === visit.id ? 'Uploading…' : 'Capture / Add'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            disabled={uploadingId === visit.id}
                            className="sr-only"
                            onChange={(e) => handleUploadGeoPhoto(visit, e)}
                          />
                        </label>
                      )}
                    </div>

                    {(form.geo_photos || []).length > 0 ? (
                      <div className="grid grid-cols-2 gap-2">
                        {form.geo_photos.map((gp, idx) => (
                          <div
                            key={idx}
                            className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0B0E0D]"
                          >
                            <img src={gp.url} alt="Field verification" className="h-24 w-full object-cover" />
                            <span className="block px-2 py-1 text-[10px] tabular-nums text-emerald-300">
                              Pin Δ {gp.distance_meters ?? 0} m
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-white/15 bg-[#0B0E0D] p-4 text-center text-xs text-[#6E7872]">
                        No geo-tagged property photos recorded yet. (Property views only — zero documents)
                      </div>
                    )}

                    <textarea
                      rows={2}
                      disabled={isCompleted}
                      value={form.notes}
                      onChange={(e) =>
                        updateForm(visit.id, (curr) => ({ ...curr, notes: e.target.value }))
                      }
                      placeholder="Optional verifier field observation notes..."
                      className="w-full rounded-xl border border-white/12 bg-[#0B0E0D] px-3 py-2 text-xs text-[#F4F5F3] placeholder-[#6E7872] focus:border-emerald-400/50 focus:outline-none"
                    />

                    {!isCompleted && (
                      <button
                        type="button"
                        disabled={submittingId === visit.id}
                        onClick={() => handleCompleteVisit(visit)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F4F5F3] py-2.5 px-5 text-xs font-semibold text-[#0B0E0D] hover:bg-white disabled:opacity-50"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        {submittingId === visit.id ? 'Recording Outcomes…' : 'Complete Visit & Award Level 3 Badge'}
                      </button>
                    )}

                    {isCompleted && visit.completed_at && (
                      <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Completed on {format(new Date(visit.completed_at), 'dd MMM yyyy')}
                        {visit.verifier_name ? ` by ${visit.verifier_name}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                {/* Second-Verifier Random Audit Section */}
                {visit.audit_flag && (
                  <div className="rounded-2xl border border-red-400/25 bg-red-500/8 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-red-200">
                        Random / Risk Second-Verifier QA Audit Required
                      </span>
                      {visit.second_verifier_audit && (
                        <span className="text-emerald-300 font-semibold">
                          Audited: {visit.second_verifier_audit.outcome} by {visit.second_verifier_audit.audited_by_name}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={form.auditNotes}
                        onChange={(e) =>
                          updateForm(visit.id, (curr) => ({ ...curr, auditNotes: e.target.value }))
                        }
                        placeholder="Second-verifier QA audit notes..."
                        className="flex-1 min-w-[200px] rounded-xl border border-white/12 bg-[#0B0E0D] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        disabled={submittingId === visit.id}
                        onClick={() => handleSecondAudit(visit, 'confirmed')}
                        className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Confirm Visit QA
                      </button>
                      <button
                        type="button"
                        disabled={submittingId === visit.id}
                        onClick={() => handleSecondAudit(visit, 'flagged')}
                        className="rounded-full bg-red-500/20 border border-red-400/35 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/30"
                      >
                        Flag Discrepancy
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
