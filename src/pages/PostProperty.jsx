import { Component, useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  ShieldCheck,
  MapPin,
  User,
  Home,
  Check,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Lock,
  UserPlus,
  RotateCcw,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import StepPropertyInfo from '../components/post/StepPropertyInfo';
import StepLocation from '../components/post/StepLocation';
import StepPhotos from '../components/post/StepPhotos';
import StepOwnerInfo from '../components/post/StepOwnerInfo';
import StepVerification from '../components/post/StepVerification';
import StepReview from '../components/post/StepReview';
import { generateChallengeCode, validateStep } from '../components/post/postHelpers';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';

const steps = [
  { id: 1, name: 'Property Info', icon: Home },
  { id: 2, name: 'Location', icon: MapPin },
  { id: 3, name: 'Photos', icon: Camera },
  { id: 4, name: 'Owner Info', icon: User },
  { id: 5, name: 'Verification', icon: ShieldCheck },
  { id: 6, name: 'Review', icon: Check },
];

function createInitialFormState() {
  return {
    listingType: 'Buy',
    propertyType: '',
    bhk: '',
    area: '',
    price: '',
    title: '',
    description: '',
    amenities: [],
    city: '',
    locality: '',
    societyName: '',
    pincode: '',
    address: '',
    latitude: '',
    longitude: '',
    photos: [],
    challengeCode: generateChallengeCode(),
    challengeCodeConfirmed: false,
    ownerRole: 'Owner',
    ownerName: null,
    ownerPhone: '',
    ownerEmail: null,
    phoneVerified: false,
    selfieVerified: false,
    selfiePreview: '',
    kycVerified: false,
    kycOutcome: null,
    ownerVerificationId: '',
    dpdpConsent: false,
    ownerAuthorized: true,
    actualOwnerName: '',
    actualOwnerPhone: '',
    readinessChecklist: [],
    visitPreferredDate: '',
    visitTimeSlot: '',
    visitContactPhone: '',
    visitConsent: false,
    ownerDeclarationAccepted: false,
  };
}

class StepErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div role="alert" className="rounded-2xl border border-red-400/35 bg-red-500/15 p-4 text-xs text-red-200">
          Something went wrong rendering this step. Please refresh or click Back to continue.
        </div>
      );
    }
    return this.props.children;
  }
}

export default function PostProperty() {
  const navigate = useNavigate();
  const { addToast, user, authLoading, openAuthDialog, refreshProperties } = useApp();

  const draftStorageKey = user ? `niwas-post-draft-${user.id || user.email}` : null;

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(() => createInitialFormState());
  const [stepErrors, setStepErrors] = useState({});
  const [submissionResult, setSubmissionResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const draftHydratedRef = useRef(false);

  // Restore saved draft state cleanly on user load
  useEffect(() => {
    if (!draftStorageKey) return undefined;
    let active = true;

    async function hydrateDraft() {
      try {
        const saved = window.localStorage.getItem(draftStorageKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (!active) return;
          if (parsed?.formData) {
            setFormData((prev) => ({
              ...createInitialFormState(),
              ...prev,
              ...parsed.formData,
              challengeCode: parsed.formData.challengeCode || generateChallengeCode(),
            }));
          }
          if (parsed?.currentStep >= 1 && parsed?.currentStep <= 6) {
            setCurrentStep(parsed.currentStep);
          }
          draftHydratedRef.current = true;
          return;
        }
      } catch {
        // Ignore corrupt local draft JSON
      }

      try {
        const res = await apiRequest('/verification/drafts');
        if (active && res?.draft?.data) {
          setFormData((prev) => ({
            ...prev,
            ...res.draft.data,
            challengeCode: res.draft.challenge_code || prev.challengeCode,
          }));
          if (res.draft.current_step) setCurrentStep(res.draft.current_step);
        }
      } catch {
        // Ignore offline/missing draft
      } finally {
        if (active) draftHydratedRef.current = true;
      }
    }

    Promise.resolve().then(hydrateDraft);
    return () => {
      active = false;
    };
  }, [draftStorageKey]);

  // Persist draft across step transitions & refreshes
  useEffect(() => {
    if (!draftStorageKey || submissionResult || !draftHydratedRef.current) return;
    try {
      const { selfiePreview: _skipLargeBase64, ...lightData } = formData;
      window.localStorage.setItem(
        draftStorageKey,
        JSON.stringify({ currentStep, formData: lightData, updatedAt: Date.now() })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [draftStorageKey, formData, currentStep, submissionResult]);

  const resolvedOwnerName = formData.ownerName ?? user?.name ?? '';
  const resolvedOwnerEmail = formData.ownerEmail ?? user?.email ?? '';

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setStepErrors((prev) => ({ ...prev, [name]: undefined }));
    if (type === 'checkbox' && name === 'amenities') {
      setFormData((prev) => ({
        ...prev,
        amenities: checked ? [...prev.amenities, value] : prev.amenities.filter((a) => a !== value),
      }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleMapPick = useCallback(({ lat, lng }) => {
    setStepErrors((prev) => ({ ...prev, pin: undefined }));
    setFormData((previous) => ({
      ...previous,
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6),
    }));
  }, []);

  const syncDraftServer = async (nextStep) => {
    if (!user) return;
    const { selfiePreview: _skip, ...lightData } = formData;
    await apiRequest('/verification/drafts', {
      method: 'PUT',
      body: JSON.stringify({
        currentStep: nextStep,
        challengeCode: formData.challengeCode,
        data: lightData,
      }),
    }).catch(() => {});
  };

  const handleNext = () => {
    const errors = validateStep(currentStep, formData, resolvedOwnerName, resolvedOwnerEmail);
    if (Object.keys(errors).length > 0) {
      setStepErrors(errors);
      addToast('Please resolve the highlighted fields before continuing.', 'error');
      return;
    }
    setStepErrors({});
    const nextStep = Math.min(currentStep + 1, steps.length);
    setCurrentStep(nextStep);
    syncDraftServer(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setStepErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    for (let s = 1; s <= 5; s += 1) {
      const errs = validateStep(s, formData, resolvedOwnerName, resolvedOwnerEmail);
      if (Object.keys(errs).length > 0) {
        setStepErrors(errs);
        setCurrentStep(s);
        addToast(`Please complete Step ${s} (${steps[s - 1].name}) before submitting.`, 'error');
        return;
      }
    }

    if (!user) {
      addToast('Sign in before submitting a property.', 'error');
      openAuthDialog();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiRequest('/properties', {
        method: 'POST',
        body: JSON.stringify({
          listingType: formData.listingType.toLowerCase(),
          propertyType: formData.propertyType,
          bedrooms: Number.parseInt(formData.bhk, 10) || undefined,
          area: Number(formData.area),
          price: Number(formData.price),
          title: formData.title,
          description: formData.description,
          amenities: formData.amenities,
          city: formData.city,
          locality: formData.locality,
          societyName: formData.societyName,
          pincode: formData.pincode,
          address: formData.address,
          latitude: formData.latitude,
          longitude: formData.longitude,
          photos: formData.photos.map(({ url, hash, captured_live, gps, timestamp, label }) => ({
            url,
            hash,
            captured_live,
            gps,
            timestamp,
            label,
          })),
          entranceChallengeCode: formData.challengeCode,
          ownerRole: formData.ownerRole,
          ownerName: resolvedOwnerName,
          ownerPhone: formData.ownerPhone,
          ownerEmail: resolvedOwnerEmail,
          ownerVerificationId: formData.ownerVerificationId,
          ownerDeclarationAccepted: formData.ownerDeclarationAccepted,
          visitSchedule: {
            preferredDate: formData.visitPreferredDate,
            timeSlot: formData.visitTimeSlot,
            contactPhone: formData.visitContactPhone || formData.ownerPhone,
          },
        }),
      });

      if (draftStorageKey) window.localStorage.removeItem(draftStorageKey);
      apiRequest('/verification/drafts', { method: 'DELETE' }).catch(() => {});
      refreshProperties?.();
      setSubmissionResult(result);
    } catch (error) {
      addToast(`Could not submit property: ${error.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    if (draftStorageKey) window.localStorage.removeItem(draftStorageKey);
    apiRequest('/verification/drafts', { method: 'DELETE' }).catch(() => {});
    setFormData(createInitialFormState());
    setStepErrors({});
    setCurrentStep(1);
    setSubmissionResult(null);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-emerald-400" />
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#A1ABA5]">
            Checking Account Session
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-14 sm:px-6">
          <div
            aria-hidden="true"
            className="animate-aurora pointer-events-none absolute left-1/2 top-1/3 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[120px]"
          />
          <div className="glow-card w-full max-w-md rounded-3xl border border-white/15 bg-[#121715]/95 p-7 text-center shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-9">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.18)]">
              <Lock className="h-6 w-6" />
            </div>

            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Account Required
            </p>
            <h1 className="font-display mt-2 text-2xl font-light tracking-tight text-white sm:text-3xl">
              Sign in to list a property
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1ABA5]">
              Before creating a listing, sign in or create an account so we can verify identity and schedule your in-person Niwas verifier visit.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => openAuthDialog('login')}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F5F3] px-6 py-3 text-sm font-semibold text-[#0B0E0D] shadow-[0_0_28px_rgba(244,245,243,0.22)] transition-all hover:bg-white"
              >
                <Lock className="h-4 w-4" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthDialog('signup')}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-[#F4F5F3] transition-colors hover:border-white/30 hover:bg-white/10"
              >
                <UserPlus className="h-4 w-4 text-emerald-300" />
                <span>Create Account (Sign Up)</span>
              </button>
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <Link
                to="/search"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1ABA5] transition-colors hover:text-white"
              >
                <span>Browse verified properties instead</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (submissionResult) {
    const prop = submissionResult.property;
    const visit = submissionResult.visit;
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121715] p-8 text-center shadow-2xl">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">
              <Check className="h-8 w-8" />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Status: Pending verification
            </p>
            <h2 className="font-display mt-1 text-2xl font-medium text-white">
              Submitted for Verifier Visit
            </h2>
            <p className="mt-2 text-sm text-[#A1ABA5]">
              Your listing is queued with initial Level {prop?.verification_level ?? 0} eligibility. Keep originals ready for physical sighting—zero paper copies are retained.
            </p>

            {visit && (
              <div className="mt-5 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-left text-xs text-emerald-200 space-y-1">
                <p className="font-semibold text-white">Scheduled Field Visit</p>
                <p className="tabular-nums">
                  Date: {visit.scheduled_at?.preferredDate} · Slot: {visit.scheduled_at?.timeSlot}
                </p>
                <p className="font-mono text-[11px] text-emerald-300">Ref: {visit.id || visit._id}</p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/search')}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F4F5F3] px-5 py-3 text-sm font-semibold text-[#0B0E0D] transition-colors hover:bg-white"
              >
                <span>Browse Marketplace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="w-full rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Submit Another Property
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-10 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]">
            <span className="text-emerald-300">Zero-Document Upload Standard</span>
            <span className="text-[#6E7872]">·</span>
            <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 text-[10px] text-[#A1ABA5]">
              Status: Draft (Auto-Saved)
            </span>
          </div>
          <h1 className="font-display mt-2 text-3xl font-light tracking-tight text-white">
            Post Your Property
          </h1>

          <div className="relative mt-8 flex items-center justify-between">
            <div className="absolute left-0 top-5 -z-10 h-0.5 w-full bg-white/10" />
            <div
              className="absolute left-0 top-5 -z-10 h-0.5 bg-emerald-400 transition-all duration-300"
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
            />

            {steps.map((step) => {
              const Icon = step.icon;
              const isActive = step.id === currentStep;
              const isCompleted = step.id < currentStep;

              return (
                <div key={step.id} className="flex flex-col items-center">
                  <button
                    type="button"
                    disabled={!isCompleted}
                    onClick={() => {
                      if (isCompleted) setCurrentStep(step.id);
                    }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                      isCompleted
                        ? 'cursor-pointer border-emerald-400 bg-emerald-400 text-[#0B0E0D]'
                        : isActive
                          ? 'border-white bg-[#121715] text-white shadow-sm'
                          : 'cursor-default border-white/15 bg-[#0B0E0D] text-[#6E7872]'
                    }`}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </button>
                  <span
                    className={`mt-2 hidden text-xs font-semibold md:block ${
                      isActive ? 'text-white' : 'text-[#6E7872]'
                    }`}
                  >
                    {step.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/12 bg-[#121715]">
          <div className="p-6 sm:p-8">
            <StepErrorBoundary key={currentStep}>
              {currentStep === 1 && (
                <StepPropertyInfo formData={formData} errors={stepErrors} onChange={handleChange} />
              )}
              {currentStep === 2 && (
                <StepLocation
                  formData={formData}
                  errors={stepErrors}
                  onChange={handleChange}
                  onMapPick={handleMapPick}
                  addToast={addToast}
                />
              )}
              {currentStep === 3 && (
                <StepPhotos
                  formData={formData}
                  setFormData={setFormData}
                  errors={stepErrors}
                  user={user}
                  openAuthDialog={openAuthDialog}
                  addToast={addToast}
                />
              )}
              {currentStep === 4 && (
                <StepOwnerInfo
                  formData={formData}
                  setFormData={setFormData}
                  resolvedOwnerName={resolvedOwnerName}
                  resolvedOwnerEmail={resolvedOwnerEmail}
                  errors={stepErrors}
                  onChange={handleChange}
                  addToast={addToast}
                />
              )}
              {currentStep === 5 && (
                <StepVerification
                  formData={formData}
                  setFormData={setFormData}
                  errors={stepErrors}
                  onChange={handleChange}
                />
              )}
              {currentStep === 6 && (
                <StepReview
                  formData={formData}
                  resolvedOwnerName={resolvedOwnerName}
                  resolvedOwnerEmail={resolvedOwnerEmail}
                  onEditStep={(step) => setCurrentStep(step)}
                />
              )}
            </StepErrorBoundary>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.02] px-6 py-4 sm:px-8">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBack}
                disabled={currentStep === 1}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                  currentStep === 1
                    ? 'cursor-not-allowed text-[#6E7872]'
                    : 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="button"
                onClick={resetForm}
                title="Reset draft"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2.5 text-xs font-medium text-[#6E7872] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Draft
              </button>
            </div>

            {currentStep < steps.length ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F3] px-6 py-2.5 text-sm font-semibold text-[#0B0E0D] shadow-sm transition-colors hover:bg-white"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-7 py-2.5 text-sm font-semibold text-[#0B0E0D] shadow-sm transition-colors hover:bg-white disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting…' : 'Submit Property (Pending Verification)'}{' '}
                <Check className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
