import { ShieldCheck, CalendarCheck, CheckCircle2, Sparkles, AlertCircle, EyeOff } from 'lucide-react';
import { POST_FIELD_CLASS, VISIT_TIME_SLOTS, getExpectedVerificationTier } from './postHelpers';

const READINESS_PAPERS = [
  'Government Photo ID proof (Aadhaar / PAN / Passport matching eKYC)',
  'Registered Sale Deed or Builder Allotment Letter (kept private — sighted in person only)',
  'Latest Municipal Property Tax Receipt or recent Electricity Bill',
];

const TIER_LADDER = [
  {
    level: 'Level 1',
    title: 'Owner identity verified',
    detail: 'Verified mobile OTP, Aadhaar/PAN eKYC outcome, and live selfie liveness match.',
  },
  {
    level: 'Level 2',
    title: 'Property location & live photos verified',
    detail: 'Map GPS pin plus 5+ live-captured timestamped property photos with entrance code.',
  },
  {
    level: 'Level 3',
    title: 'Visited & papers sighted by a Niwas verifier',
    detail: 'In-person visit confirms original papers match the owner. Paid priority badge tier.',
  },
];

export default function StepVerification({
  formData,
  setFormData,
  errors = {},
  onChange,
}) {
  const expectedTier = getExpectedVerificationTier(formData);
  const todayMin = new Date().toISOString().slice(0, 10);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2.5 text-xl font-medium text-white">
          <ShieldCheck className="h-5 w-5 text-emerald-400" /> In-Person Verification Visit
        </h2>
        <span className="text-[11px] uppercase tracking-[0.16em] text-[#6E7872]">
          Step 5 of 6
        </span>
      </div>

      {/* Zero Document Upload Rule Notice */}
      <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/12 p-5 text-xs leading-relaxed text-emerald-100">
        <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-white">No Document Uploads Required</p>
          <p>
            You do not need to upload any documents. A Niwas verifier will visit, view your ownership papers in person, and confirm them. Your papers are never copied or stored.
          </p>
        </div>
      </div>

      {/* Visual Verification Ladder */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Verification Tiers Ladder
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {TIER_LADDER.map((tier, idx) => {
            const tierNum = idx + 1;
            const achieved =
              expectedTier.level >= tierNum || (tierNum === 3 && Boolean(formData.visitPreferredDate));
            return (
              <div
                key={tier.level}
                className={`rounded-2xl border p-4 transition-colors ${
                  achieved
                    ? 'border-emerald-400/40 bg-emerald-500/10'
                    : 'border-white/10 bg-[#0B0E0D]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className={achieved ? 'text-emerald-300' : 'text-[#6E7872]'}>
                    {tier.level}
                  </span>
                  {achieved && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                </div>
                <p className="mt-2 text-sm font-semibold text-white">{tier.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1ABA5]">{tier.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visit Readiness Checklist */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0E0D] p-5 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
          Keep Originals Ready at the Property (Sighted Only — Never Uploaded)
        </p>
        <div className="space-y-2">
          {READINESS_PAPERS.map((paper) => {
            const checked = (formData.readinessChecklist || []).includes(paper);
            return (
              <label
                key={paper}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-[#121715] px-3.5 py-2.5 text-xs text-[#F4F5F3]"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      readinessChecklist: e.target.checked
                        ? [...(prev.readinessChecklist || []), paper]
                        : (prev.readinessChecklist || []).filter((i) => i !== paper),
                    }))
                  }
                  className="accent-emerald-400"
                />
                <span>{paper}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Schedule Physical Visit + Level 3 Fee Placeholder */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0E0D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <CalendarCheck className="h-4 w-4 text-emerald-400" />
            <span>Schedule In-Person Verifier Visit</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <Sparkles className="h-3 w-3" /> Level 3 Badge Tier: ₹999 (Launch Preview: ₹0 due)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
              Preferred Visit Date *
            </label>
            <input
              type="date"
              name="visitPreferredDate"
              min={todayMin}
              value={formData.visitPreferredDate || ''}
              onChange={onChange}
              className={`${POST_FIELD_CLASS} ${errors.visitDate ? 'border-red-400/70' : ''}`}
            />
            {errors.visitDate && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.visitDate}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
              Confirm Contact Phone
            </label>
            <input
              type="tel"
              name="visitContactPhone"
              value={formData.visitContactPhone || formData.ownerPhone || ''}
              onChange={onChange}
              placeholder="+91 98XXX XXXXX"
              className={POST_FIELD_CLASS}
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
            Select Time Slot *
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {VISIT_TIME_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, visitTimeSlot: slot }))}
                className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                  formData.visitTimeSlot === slot
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/10 bg-[#121715] text-[#A1ABA5] hover:border-white/25'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
          {errors.visitSlot && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.visitSlot}
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#A1ABA5]">
          <input
            type="checkbox"
            checked={Boolean(formData.visitConsent)}
            onChange={(e) => setFormData((prev) => ({ ...prev, visitConsent: e.target.checked }))}
            className="mt-0.5 accent-emerald-400"
          />
          <span>
            I consent to a Niwas verifier visiting this address at the chosen slot to sight original papers in person (with zero copying/storage).
          </span>
        </label>
        {errors.visitConsent && (
          <p className="flex items-center gap-1 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.visitConsent}
          </p>
        )}
      </div>

      {/* Mandatory Legal Owner Declaration */}
      <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 space-y-2">
        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-amber-100">
          <input
            type="checkbox"
            checked={Boolean(formData.ownerDeclarationAccepted)}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, ownerDeclarationAccepted: e.target.checked }))
            }
            className="mt-0.5 accent-emerald-400"
          />
          <span>
            I confirm I am the owner or authorized to list this property and the information is true. I understand that false listings will be removed and my account may be blocked.
          </span>
        </label>
        {errors.ownerDeclaration && (
          <p className="flex items-center gap-1 text-xs text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {errors.ownerDeclaration}
          </p>
        )}
      </div>
    </div>
  );
}
