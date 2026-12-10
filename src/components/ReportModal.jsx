import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, MapPin, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ReportModal({ isOpen, onClose, propertyId, propertyTitle, propertyLocation }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const { addToast, submitReport, user, openAuthDialog } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const reasons = [
    'Property unavailable',
    'Incorrect price',
    'Incorrect property type',
    'Wrong location',
    'Misleading photos',
    'Property does not exist',
    'Suspicious lister',
    'Other',
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) {
      addToast('Please select a reason for reporting.', 'error');
      return;
    }

    if (!user) {
      addToast('Sign in before submitting a report.', 'error');
      openAuthDialog();
      return;
    }

    setIsSubmitting(true);
    try {
      await submitReport({ propertyId, reason, details });
      addToast('Report submitted successfully. Our verification team will review this listing.');
      setReason('');
      setDetails('');
      onClose();
    } catch (error) {
      addToast(`Could not submit report: ${error.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        className="animate-fade-in relative my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#121715] p-6 text-[#F4F5F3] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report dialog"
          className="absolute right-5 top-5 rounded-full p-2 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-red-400/25 bg-red-500/15 text-red-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-xl font-medium text-white" id="report-modal-title">
              Report Reality Mismatch
            </h3>
            <p className="mt-1 text-sm text-[#A1ABA5]">
              Did a visit or call contradict this listing? Help keep Niwas evidence accurate.
            </p>
          </div>
        </div>

        {(propertyTitle || propertyLocation) && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0B0E0D] px-4 py-3 text-xs">
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">{propertyTitle || `Property #${propertyId}`}</p>
              {propertyLocation && (
                <p className="mt-0.5 flex items-center gap-1 truncate text-[#A1ABA5]">
                  <MapPin className="h-3 w-3 shrink-0 text-emerald-400" />
                  <span>{propertyLocation}</span>
                </p>
              )}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#A1ABA5]">
              <ShieldAlert className="h-3 w-3 text-amber-400" />
              Audit trigger
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {!user && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <span>Sign in required before submitting a report.</span>
              <button
                type="button"
                onClick={openAuthDialog}
                className="shrink-0 rounded-full bg-[#F4F5F3] px-3.5 py-1.5 text-xs font-semibold text-[#0B0E0D] hover:bg-white"
              >
                Sign in
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {reasons.map((r) => (
              <label
                key={r}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  reason === r
                    ? 'border-red-400/40 bg-red-500/15 text-red-300'
                    : 'border-white/10 bg-[#0B0E0D] text-[#F4F5F3] hover:border-white/25'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="accent-red-400"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>

          <div>
            <label htmlFor="report-details" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
              Additional Details (Optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              className="w-full rounded-xl border border-white/12 bg-[#0B0E0D] px-3.5 py-2.5 text-sm text-[#F4F5F3] placeholder:text-[#6E7872] focus:border-white/35 focus:outline-none focus:ring-4 focus:ring-white/10"
              placeholder="Share what differed (e.g. actual asking price, availability, configuration)..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#F4F5F3] transition-colors hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-full bg-red-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-600 disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting…' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
