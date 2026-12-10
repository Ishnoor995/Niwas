import { Link } from 'react-router-dom';
import { Check, ShieldCheck, AlertTriangle } from 'lucide-react';
import { getExpectedVerificationTier } from './postHelpers';

export default function StepReview({
  formData,
  resolvedOwnerName,
  resolvedOwnerEmail,
  onEditStep,
}) {
  const tier = getExpectedVerificationTier(formData);
  const livePhotoCount = (formData.photos || []).filter((p) => p.captured_live).length;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2.5 text-xl font-medium text-white">
          <Check className="h-5 w-5 text-emerald-400" /> Review &amp; Submit
        </h2>
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E7872]">
          Step 6 of 6
        </span>
      </div>

      {/* Expected Level & Lifecycle Banner */}
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/12 p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
            <ShieldCheck className="h-4 w-4" /> Expected Verification Outcome
          </span>
          <span className="rounded-full bg-[#0B0E0D] px-3 py-1 text-xs font-semibold text-white">
            Level {tier.level} Eligible · Status: Pending verification
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#E4E7E4]">
          {tier.badgeLabel}. Lifecycle: <strong className="text-white">Draft &rarr; Pending verification &rarr; Live (Level 1 or 2) &rarr; Verified (Level 3) &rarr; Expired or Removed</strong>.
        </p>
      </div>

      <div className="grid gap-4">
        {/* Step 1 Summary */}
        <div className="relative rounded-2xl border border-white/10 bg-[#0B0E0D] p-5">
          <button
            type="button"
            onClick={() => onEditStep(1)}
            className="absolute right-4 top-4 text-xs font-semibold text-emerald-300 hover:underline"
          >
            Edit
          </button>
          <h4 className="mb-3 text-sm font-bold text-white">1. Property Info</h4>
          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <span className="text-[#6E7872]">Category:</span>
            <span className="font-semibold text-[#F4F5F3]">
              {formData.listingType} · {formData.propertyType || '-'}
            </span>
            <span className="text-[#6E7872]">Configuration:</span>
            <span className="font-semibold text-[#F4F5F3]">
              {formData.bhk ? `${formData.bhk} BHK` : '-'}
            </span>
            <span className="text-[#6E7872]">Area &amp; Rate:</span>
            <span className="tabular-nums font-semibold text-[#F4F5F3]">
              {formData.area ? `${formData.area} sq ft` : '-'}
              {Number(formData.area) > 0 && Number(formData.price) > 0
                ? ` (₹${Math.round(Number(formData.price) / Number(formData.area)).toLocaleString('en-IN')}/sq ft)`
                : ''}
            </span>
            <span className="text-[#6E7872]">Asking Price:</span>
            <span className="tabular-nums font-semibold text-[#F4F5F3]">
              {formData.price ? `₹${Number(formData.price).toLocaleString('en-IN')}` : '-'}
            </span>
            <span className="text-[#6E7872]">Title:</span>
            <span className="truncate font-semibold text-[#F4F5F3]">{formData.title || '-'}</span>
          </div>
        </div>

        {/* Step 2 Summary */}
        <div className="relative rounded-2xl border border-white/10 bg-[#0B0E0D] p-5">
          <button
            type="button"
            onClick={() => onEditStep(2)}
            className="absolute right-4 top-4 text-xs font-semibold text-emerald-300 hover:underline"
          >
            Edit
          </button>
          <h4 className="mb-3 text-sm font-bold text-white">2. Location</h4>
          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <span className="text-[#6E7872]">City &amp; Sector:</span>
            <span className="font-semibold text-[#F4F5F3]">
              {formData.locality || '-'}, {formData.city || '-'}
            </span>
            <span className="text-[#6E7872]">Society &amp; Pincode:</span>
            <span className="tabular-nums font-semibold text-[#F4F5F3]">
              {formData.societyName || '-'} · {formData.pincode || '-'}
            </span>
            <span className="text-[#6E7872]">GPS Pin:</span>
            <span className="tabular-nums font-semibold text-[#F4F5F3]">
              {formData.latitude && formData.longitude
                ? `${formData.latitude}, ${formData.longitude}`
                : 'Not pinned'}
            </span>
          </div>
        </div>

        {/* Step 3 Summary */}
        <div className="relative rounded-2xl border border-white/10 bg-[#0B0E0D] p-5">
          <button
            type="button"
            onClick={() => onEditStep(3)}
            className="absolute right-4 top-4 text-xs font-semibold text-emerald-300 hover:underline"
          >
            Edit
          </button>
          <h4 className="mb-3 text-sm font-bold text-white">3. Photos &amp; Presence Code</h4>
          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <span className="text-[#6E7872]">Photos Added:</span>
            <span className="font-semibold text-[#F4F5F3]">
              {(formData.photos || []).length} photos ({livePhotoCount} live-captured)
            </span>
            <span className="text-[#6E7872]">Entrance Code:</span>
            <span className="font-mono font-semibold text-emerald-300">
              {formData.challengeCode} {formData.challengeCodeConfirmed ? '(Included)' : '(Unconfirmed)'}
            </span>
          </div>
          {livePhotoCount < (formData.photos || []).length && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Gallery-uploaded photos carry a &ldquo;Not live-captured&rdquo; marker until on-site inspection.
            </p>
          )}
        </div>

        {/* Step 4 Summary */}
        <div className="relative rounded-2xl border border-white/10 bg-[#0B0E0D] p-5">
          <button
            type="button"
            onClick={() => onEditStep(4)}
            className="absolute right-4 top-4 text-xs font-semibold text-emerald-300 hover:underline"
          >
            Edit
          </button>
          <h4 className="mb-3 text-sm font-bold text-white">4. Owner Identity Verification</h4>
          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <span className="text-[#6E7872]">Role &amp; Name:</span>
            <span className="font-semibold text-[#F4F5F3]">
              {resolvedOwnerName || '-'} ({formData.ownerRole})
            </span>
            <span className="text-[#6E7872]">Phone &amp; Email:</span>
            <span className="tabular-nums font-semibold text-[#F4F5F3]">
              {formData.ownerPhone || '-'} · {resolvedOwnerEmail || '-'}
            </span>
            <span className="text-[#6E7872]">eKYC &amp; Liveness:</span>
            <span className="font-semibold text-emerald-300">
              {formData.kycVerified
                ? `Verified (${formData.kycOutcome?.selfie_match_score || 90}% match)`
                : 'Pending'}
            </span>
          </div>
        </div>

        {/* Step 5 Summary */}
        <div className="relative rounded-2xl border border-white/10 bg-[#0B0E0D] p-5">
          <button
            type="button"
            onClick={() => onEditStep(5)}
            className="absolute right-4 top-4 text-xs font-semibold text-emerald-300 hover:underline"
          >
            Edit
          </button>
          <h4 className="mb-3 text-sm font-bold text-white">5. Field Verification Visit</h4>
          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <span className="text-[#6E7872]">Paper Uploads:</span>
            <span className="font-semibold text-emerald-300">
              None — Physical sighting only
            </span>
            <span className="text-[#6E7872]">Scheduled Slot:</span>
            <span className="tabular-nums font-semibold text-[#F4F5F3]">
              {formData.visitPreferredDate || '-'} at {formData.visitTimeSlot || '-'}
            </span>
            <span className="text-[#6E7872]">Owner Declaration:</span>
            <span className="font-semibold text-[#F4F5F3]">
              {formData.ownerDeclarationAccepted ? 'Accepted' : 'Pending'}
            </span>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#6E7872]">
        By submitting, your verification record is protected under the DPDP Act 2023. Review our{' '}
        <Link to="/privacy" target="_blank" className="text-emerald-300 underline">
          Privacy Policy
        </Link>.
      </p>
    </div>
  );
}
