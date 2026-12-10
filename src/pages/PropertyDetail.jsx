import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronRight,
  MapPin,
  Share2,
  Heart,
  Flag,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Car,
  Zap,
  Shield,
  Dumbbell,
  Waves,
  Trees,
  Wifi,
  Droplets,
  ArrowLeft,
  Phone,
  Calendar,
  Check,
  Copy,
  Send,
  X,
} from 'lucide-react';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ImageGallery from '../components/ImageGallery';
import TrustScore from '../components/TrustScore';
import TrustScoreBreakdown from '../components/TrustScoreBreakdown';
import VerificationBadge from '../components/VerificationBadge';
import VerificationTimeline from '../components/VerificationTimeline';
import DocumentTable from '../components/DocumentTable';
import PropertyMap from '../components/PropertyMap';
import PropertyCard from '../components/PropertyCard';
import ReportModal from '../components/ReportModal';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import { formatFullPrice, formatArea, getBHKLabel, getPricePerSqFt } from '../utils/formatters';
import { getTimeSince, getAvailabilityStatus, getBadgeExpiryStatus } from '../utils/verification';

const VISIT_TIME_SLOTS = ['10:00 AM', '12:00 PM', '03:00 PM', '05:30 PM'];

function getDefaultVisitDate() {
  const tomorrow = new Date(Date.now() + 86400000);
  return tomorrow.toISOString().split('T')[0];
}

async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) throw new Error('Clipboard access unavailable');
}

const getAmenityIcon = (amenity) => {
  const normalized = amenity.toLowerCase();
  if (normalized.includes('parking')) return <Car className="h-4 w-4" />;
  if (normalized.includes('power backup')) return <Zap className="h-4 w-4" />;
  if (normalized.includes('security')) return <Shield className="h-4 w-4" />;
  if (normalized.includes('gym')) return <Dumbbell className="h-4 w-4" />;
  if (normalized.includes('pool')) return <Waves className="h-4 w-4" />;
  if (normalized.includes('park') || normalized.includes('garden')) return <Trees className="h-4 w-4" />;
  if (normalized.includes('wifi') || normalized.includes('internet')) return <Wifi className="h-4 w-4" />;
  if (normalized.includes('water')) return <Droplets className="h-4 w-4" />;
  return <CheckCircle2 className="h-4 w-4" />;
};

const PropertyDetail = () => {
  const { id } = useParams();
  const { properties, user, toggleSaveProperty, isPropertySaved, addToast, refreshProperties } = useApp();

  const [detailState, setDetailState] = useState({ fetchedKey: null, property: null });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [confirmingAvailability, setConfirmingAvailability] = useState(false);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const [contactForm, setContactForm] = useState({
    name: null,
    phone: '',
    email: null,
    message: '',
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [inquirySent, setInquirySent] = useState(null);

  const [visitForm, setVisitForm] = useState({
    name: null,
    phone: '',
    preferredDate: getDefaultVisitDate(),
    timeSlot: VISIT_TIME_SLOTS[0],
    notes: '',
  });
  const [visitSubmitting, setVisitSubmitting] = useState(false);
  const [scheduledVisit, setScheduledVisit] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const detailKey = `${id}:${user?.id || 'guest'}`;

  useEffect(() => {
    let active = true;
    apiRequest(`/properties/${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) {
          setDetailState({ fetchedKey: detailKey, property: res?.property || null });
        }
      })
      .catch(() => {
        if (active) setDetailState({ fetchedKey: detailKey, property: null });
      });
    return () => {
      active = false;
    };
  }, [id, detailKey]);

  useEffect(() => {
    if (!isVisitModalOpen || !visitForm.preferredDate) return undefined;
    let active = true;
    apiRequest(
      `/properties/${encodeURIComponent(id)}/visits/slots?date=${encodeURIComponent(visitForm.preferredDate)}`
    )
      .then((res) => {
        if (!active) return;
        const booked = Array.isArray(res?.bookedSlots) ? res.bookedSlots : [];
        setBookedSlots(booked);
        const firstOpen = (res?.availableSlots || []).find((s) => !booked.includes(s));
        if (firstOpen && booked.includes(visitForm.timeSlot)) {
          setVisitForm((prev) => ({ ...prev, timeSlot: firstOpen }));
        }
      })
      .catch(() => {
        if (active) setBookedSlots([]);
      });
    return () => {
      active = false;
    };
  }, [id, isVisitModalOpen, visitForm.preferredDate, visitForm.timeSlot]);

  useEffect(() => {
    if (!isContactModalOpen && !isVisitModalOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsContactModalOpen(false);
        setIsVisitModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isContactModalOpen, isVisitModalOpen]);

  const detailLoading = detailState.fetchedKey !== detailKey;
  const detailProperty = detailState.property;
  const property =
    detailProperty && (detailProperty.id === id || detailProperty._id === id)
      ? detailProperty
      : properties.find((item) => item.id === id);

  if (!property && detailLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-emerald-400" />
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#A1ABA5]">
            Loading Verified Listing
          </p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
        <Navbar />
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-medium text-white">Property Not Found</h2>
          <p className="mt-2 max-w-md text-sm text-[#A1ABA5]">
            The property you are looking for might have been removed or is temporarily unavailable.
          </p>
          <Link
            to="/search"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-6 py-2.5 text-sm font-semibold text-[#0B0E0D] transition-colors hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" /> Browse Verified Homes
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const similarProperties = properties
    .filter((item) => item.city === property.city && item.id !== property.id)
    .slice(0, 3);

  const saved = isPropertySaved(property.id);
  const availability = getAvailabilityStatus(property.availabilityStatus);
  const badgeExpiry = getBadgeExpiryStatus(property.lastVerifiedAt);
  const documents = property.verification?.documentsReviewed?.items || [];
  const verifiedDocsCount = documents.filter(
    (doc) => doc.status === 'reviewed' || doc.status === 'verified',
  ).length;

  const ownerType = property.owner?.type || 'Owner';
  const rawPhone = property.owner?.phone || '+91 98765 43210';
  const hasVisiblePhone = !rawPhone.includes('••••');
  const resolvedContactName = contactForm.name ?? user?.name ?? '';
  const resolvedContactEmail = contactForm.email ?? user?.email ?? '';
  const resolvedVisitName = visitForm.name ?? user?.name ?? '';

  const handleToggleSave = () => {
    const didToggle = toggleSaveProperty(property.id);
    if (didToggle) {
      addToast(saved ? 'Removed from saved homes.' : 'Property saved to your shortlist.');
    }
  };

  const handleShare = async () => {
    try {
      await copyText(window.location.href);
      setLinkCopied(true);
      addToast('Property link copied to clipboard.');
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      addToast('Could not copy link automatically. Copy URL from the address bar.', 'info');
    }
  };

  const handleCopyPhone = async () => {
    if (!hasVisiblePhone) {
      setIsContactModalOpen(true);
      return;
    }
    try {
      await copyText(rawPhone);
      addToast(`Phone number ${rawPhone} copied.`);
    } catch {
      addToast(`Lister phone: ${rawPhone}`, 'info');
    }
  };

  const openContactModal = () => {
    setContactForm((prev) => ({
      ...prev,
      message:
        prev.message ||
        `Hi ${property.owner?.name || 'there'}, I'm interested in "${property.title}" in ${property.locality}, ${property.city}. Could you confirm availability and share next steps?`,
    }));
    setIsContactModalOpen(true);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (resolvedContactName.trim().length < 2) {
      addToast('Please enter your name.', 'error');
      return;
    }
    if (contactForm.phone.replace(/\D/g, '').length < 7) {
      addToast('Please enter a valid phone number.', 'error');
      return;
    }
    if (contactForm.message.trim().length < 5) {
      addToast('Please write a brief inquiry message.', 'error');
      return;
    }

    setContactSubmitting(true);
    try {
      const payload = {
        name: resolvedContactName.trim(),
        phone: contactForm.phone.trim(),
        email: resolvedContactEmail.trim(),
        message: contactForm.message.trim(),
      };
      const data = await apiRequest(`/properties/${encodeURIComponent(property.id)}/contact`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setInquirySent(data?.inquiry || { ...payload, createdAt: new Date().toISOString() });
      setIsContactModalOpen(false);
      addToast(`Inquiry sent to ${property.owner?.name || ownerType}.`);
    } catch (error) {
      addToast(error.message || 'Could not send inquiry.', 'error');
    } finally {
      setContactSubmitting(false);
    }
  };

  const handleVisitSubmit = async (e) => {
    e.preventDefault();
    if (resolvedVisitName.trim().length < 2) {
      addToast('Please enter your name.', 'error');
      return;
    }
    if (visitForm.phone.replace(/\D/g, '').length < 7) {
      addToast('Please enter a valid phone number.', 'error');
      return;
    }
    if (!visitForm.preferredDate) {
      addToast('Please select a visit date.', 'error');
      return;
    }

    setVisitSubmitting(true);
    try {
      const payload = {
        name: resolvedVisitName.trim(),
        phone: visitForm.phone.trim(),
        preferredDate: visitForm.preferredDate,
        timeSlot: visitForm.timeSlot,
        notes: visitForm.notes.trim(),
      };
      const data = await apiRequest(`/properties/${encodeURIComponent(property.id)}/visits`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setScheduledVisit(data?.visit || payload);
      setBookedSlots((prev) => Array.from(new Set([...prev, visitForm.timeSlot])));
      setIsVisitModalOpen(false);
      addToast(`Physical visit confirmed for ${visitForm.preferredDate} at ${visitForm.timeSlot}.`);
    } catch (error) {
      addToast(error.message || 'Could not schedule physical visit.', 'error');
    } finally {
      setVisitSubmitting(false);
    }
  };

  const canConfirmAvailability = Boolean(
    user &&
      (user.role === 'admin' ||
        (property.ownerUserId && property.ownerUserId === user.id) ||
        (property.owner?.email && user.email && property.owner.email.toLowerCase() === user.email.toLowerCase()))
  );

  const handleConfirmAvailability = async () => {
    setConfirmingAvailability(true);
    try {
      const res = await apiRequest(`/properties/${encodeURIComponent(property.id)}/confirm-availability`, {
        method: 'POST',
      });
      if (res?.property) setDetailState({ fetchedKey: detailKey, property: res.property });
      refreshProperties?.();
      addToast('Availability confirmed fresh for the next 24 hours.');
    } catch (error) {
      addToast(error.message || 'Could not confirm availability.', 'error');
    } finally {
      setConfirmingAvailability(false);
    }
  };

  const verificationItems = [
    {
      title: 'Property Existence',
      status: property.verification?.propertyExists?.status,
      detail: `${property.verification?.propertyExists?.method || 'Physical inspection'} · ${getTimeSince(property.verification?.propertyExists?.date)}${property.verification?.propertyExists?.verifier ? ` · ${property.verification.propertyExists.verifier}` : ''}`,
    },
    {
      title: 'Location & GPS',
      status: property.verification?.locationVerified?.status,
      detail: `${property.verification?.locationVerified?.method || 'Location check'} · ${getTimeSince(property.verification?.locationVerified?.date)}`,
    },
    {
      title: 'Availability Freshness',
      status: property.verification?.availabilityVerified?.status,
      detail: `Confirmed ${getTimeSince(property.verification?.availabilityVerified?.date)}${property.verification?.availabilityVerified?.confirmedBy ? ` · by ${property.verification.availabilityVerified.confirmedBy}` : ''}`,
    },
    {
      title: 'Owner identity verified',
      status: property.verification?.ownerVerified?.status,
      detail: `${property.verification?.ownerVerified?.method || 'eKYC & selfie check'} · ${getTimeSince(property.verification?.ownerVerified?.date)}`,
    },
    {
      title: 'Photos & Media',
      status: property.verification?.photosVerified?.status,
      detail: `${property.verification?.photosVerified?.capturedBy || 'Photo review'} · ${property.verification?.photosVerified?.count || property.images?.length || 0} items`,
    },
    {
      title: 'Paper Sighting (In-Person)',
      status: verifiedDocsCount === documents.length && documents.length > 0 ? 'verified' : 'pending',
      label: verifiedDocsCount === documents.length && documents.length > 0 ? 'sighted' : 'scheduled',
      detail:
        property.papers_sighted_label ||
        `${verifiedDocsCount} of ${documents.length} original papers sighted in person (no copies stored)`,
    },
  ];

  const inputClass =
    'w-full rounded-xl border border-white/12 bg-[#0B0E0D] px-3.5 py-2.5 text-sm text-[#F4F5F3] placeholder:text-[#6E7872] focus:border-white/35 focus:outline-none focus:ring-4 focus:ring-white/10 transition-colors';

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E0D] pb-24 text-[#F4F5F3] lg:pb-0">
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-10">
          <nav className="flex items-center overflow-x-auto whitespace-nowrap text-xs font-medium text-[#6E7872] scrollbar-hide">
            <Link to="/" className="transition-colors hover:text-white">Home</Link>
            <ChevronRight className="mx-2 h-3.5 w-3.5 shrink-0" />
            <Link to={`/search?city=${encodeURIComponent(property.city)}`} className="transition-colors hover:text-white">
              {property.city}
            </Link>
            <ChevronRight className="mx-2 h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-semibold text-[#F4F5F3]">{property.title}</span>
          </nav>
        </div>

        <div className="mx-auto mb-6 max-w-7xl px-4 sm:px-6 lg:px-10">
          <ImageGallery images={property.images} />
        </div>

        <div className="mx-auto mb-8 max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="rounded-3xl border border-white/12 bg-[#121715] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#F4F5F3]">
                    {property.listingType}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      availability.label === 'Available'
                        ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                        : 'border-red-400/25 bg-red-500/15 text-red-300'
                    }`}
                  >
                    {availability.label === 'Available' && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                    )}
                    {availability.label}
                  </span>
                  {property.verification?.ownerIdentity?.verified && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Owner identity verified
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                      badgeExpiry.expired
                        ? 'border-amber-400/30 bg-amber-500/15 text-amber-200'
                        : 'border-white/12 bg-white/5 text-[#A1ABA5]'
                    }`}
                  >
                    {badgeExpiry.lastVerifiedLabel}
                    {badgeExpiry.expired ? ' (Expired — 6m+)' : ''}
                  </span>
                </div>

                <h1 className="font-display text-2xl font-medium tracking-tight text-white sm:text-3xl">
                  {property.title}
                </h1>

                <div className="mt-2 flex items-center text-sm text-[#A1ABA5]">
                  <MapPin className="mr-1.5 h-4 w-4 shrink-0 text-[#6E7872]" />
                  <span>{property.locality}, {property.city}</span>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {property.bedrooms != null && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F5F3]">
                      {getBHKLabel(property.bedrooms)}
                    </span>
                  )}
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F5F3]">
                    {formatArea(property.area, property.propertyType)}
                  </span>
                  {property.floor != null && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F5F3]">
                      Floor {property.floor}
                    </span>
                  )}
                  {property.facing && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F5F3]">
                      {property.facing} Facing
                    </span>
                  )}
                  {property.furnishing && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F5F3]">
                      {property.furnishing}
                    </span>
                  )}
                  {property.age && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F4F5F3]">
                      {property.age} old
                    </span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-start border-t border-white/10 pt-5 md:items-end md:border-t-0 md:pt-0">
                <div className="font-display tabular-nums text-3xl font-semibold tracking-tight text-white">
                  {formatFullPrice(property.price, property.listingType)}
                </div>
                <div className="tabular-nums mt-0.5 text-xs font-medium text-[#6E7872]">
                  {getPricePerSqFt(property.price, property.area)}
                </div>

                <div className="mt-5 flex w-full items-center justify-between gap-4 md:justify-end">
                  <TrustScore score={property.trustScore?.total || 0} size="sm" />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSave}
                      aria-label={saved ? 'Remove from saved properties' : 'Save property'}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                        saved
                          ? 'border-red-400/35 bg-red-500/15 text-red-400 shadow-[0_0_16px_rgba(248,113,113,0.2)]'
                          : 'border-white/12 bg-white/5 text-[#A1ABA5] hover:border-white/30 hover:bg-white/10 hover:text-white'
                      }`}
                      title={saved ? 'Remove from saved' : 'Save Property'}
                    >
                      <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      aria-label="Share property link"
                      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                        linkCopied
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/12 bg-white/5 text-[#A1ABA5] hover:border-white/30 hover:bg-white/10 hover:text-white'
                      }`}
                      title="Copy Share Link"
                    >
                      {linkCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsReportModalOpen(true)}
                      aria-label="Report listing mismatch"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#A1ABA5] transition-colors hover:border-red-400/35 hover:bg-red-500/15 hover:text-red-400"
                      title="Report Reality Mismatch"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto mb-14 max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-8 lg:flex-row">
            <div className="w-full space-y-8 lg:w-[62%]">
              {/* Signature Trust & Evidence Panel */}
              <section
                id="trust-panel"
                className="overflow-hidden rounded-3xl border border-white/12 border-t-2 border-t-emerald-400 bg-[#121715]"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-white/[0.02] px-6 py-5 sm:px-8">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Niwas Verification Ledger</span>
                    </div>
                    <h2 className="font-display mt-1 text-xl font-medium text-white sm:text-2xl">
                      Trust &amp; Dated Evidence
                    </h2>
                  </div>
                  <TrustScore score={property.trustScore?.total || 0} size="md" />
                </div>

                <div className="space-y-8 p-6 sm:p-8">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {verificationItems.map((item) => (
                      <div
                        key={item.title}
                        className="flex flex-col justify-between gap-2.5 rounded-2xl border border-white/10 bg-[#0B0E0D]/70 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F4F5F3]">{item.title}</span>
                          <VerificationBadge status={item.status} label={item.label || item.status} />
                        </div>
                        <p className="text-xs leading-relaxed text-[#A1ABA5]">{item.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E7872]">
                      Score Breakdown
                    </h3>
                    <TrustScoreBreakdown breakdown={property.trustScore?.breakdown} />
                  </div>

                  <div>
                    <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E7872]">
                      Verification Timeline
                    </h3>
                    <VerificationTimeline history={property.verificationHistory} />
                  </div>
                </div>
              </section>

              {/* Physical Paper Sighting Outcomes */}
              <section className="overflow-hidden rounded-3xl border border-white/12 bg-[#121715]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-6 py-5 sm:px-8">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                      In-Person Verification
                    </p>
                    <h2 className="font-display mt-0.5 text-xl font-medium text-white">
                      {property.papers_sighted_label ||
                        (verifiedDocsCount > 0 && property.lastVerifiedAt
                          ? `Documents sighted and matched to owner on ${new Date(property.lastVerifiedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                          : 'On-Site Paper Sighting')}
                    </h2>
                  </div>
                  <span className="tabular-nums rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                    {verifiedDocsCount} of {documents.length} sighted
                  </span>
                </div>
                <div className="p-6 sm:p-8">
                  <DocumentTable documents={documents} />
                  <div className="mt-5 flex gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <p>
                      <strong>Legal Safety Notice:</strong> Niwas records only in-person paper sighting and owner identity confirmation (valid 6 months from the last verified date). This does not constitute a formal legal title opinion. Always consult independent legal counsel before closing.
                    </p>
                  </div>
                </div>
              </section>

              {/* Description */}
              <section className="rounded-3xl border border-white/12 bg-[#121715] p-6 sm:p-8">
                <h2 className="font-display mb-3 text-xl font-medium text-white">About this property</h2>
                <div className="space-y-3 text-sm leading-relaxed text-[#A1ABA5] sm:text-base">
                  {(property.description || '').split('\n').map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {/* Amenities */}
              <section className="rounded-3xl border border-white/12 bg-[#121715] p-6 sm:p-8">
                <h2 className="font-display mb-4 text-xl font-medium text-white">Amenities</h2>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {property.amenities?.map((amenity, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B0E0D]/70 px-3.5 py-3"
                    >
                      <span className="text-emerald-300">{getAmenityIcon(amenity)}</span>
                      <span className="text-sm font-medium text-[#F4F5F3]">{amenity}</span>
                    </div>
                  ))}
                  {(!property.amenities || property.amenities.length === 0) && (
                    <p className="col-span-full text-sm text-[#6E7872]">No amenities listed.</p>
                  )}
                </div>
              </section>
            </div>

            {/* Right Sidebar */}
            <aside className="w-full lg:w-[38%]">
              <div className="sticky top-24 space-y-6">
                <div className="rounded-3xl border border-white/12 bg-[#121715] p-6">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F4F5F3] text-lg font-bold uppercase text-[#0B0E0D]">
                      {property.owner?.avatar ? (
                        <img src={property.owner.avatar} alt={property.owner.name} className="h-full w-full object-cover" />
                      ) : (
                        property.owner?.name?.charAt(0) || 'U'
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-lg font-bold text-white">
                          {property.owner?.name || 'Property Lister'}
                        </h3>
                        {property.verification?.ownerVerified?.status === 'verified' && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A1ABA5]">
                        <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-semibold text-[#F4F5F3]">
                          {ownerType}
                        </span>
                        {property.owner?.responseRate && (
                          <span>{property.owner.responseRate}% response rate</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#0B0E0D] py-3 text-sm font-semibold text-[#F4F5F3] transition-colors hover:border-white/25 hover:bg-white/[0.04]"
                    title={hasVisiblePhone ? 'Copy phone number' : 'Click to message lister'}
                  >
                    <Phone className="h-4 w-4 text-emerald-400" />
                    <span className="tabular-nums">{rawPhone}</span>
                    {hasVisiblePhone && <Copy className="ml-1 h-3.5 w-3.5 text-[#6E7872]" />}
                  </button>

                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={openContactModal}
                      className="w-full rounded-full bg-[#F4F5F3] py-3 text-sm font-semibold text-[#0B0E0D] shadow-sm transition-colors hover:bg-white"
                    >
                      {inquirySent ? `Message ${ownerType} Again` : `Contact ${ownerType}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsVisitModalOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 py-3 text-sm font-semibold text-[#F4F5F3] transition-colors hover:border-white/30 hover:bg-white/10"
                    >
                      <Calendar className="h-4 w-4 text-[#A1ABA5]" />
                      {scheduledVisit ? 'Reschedule Physical Visit' : 'Schedule Physical Visit'}
                    </button>
                    {canConfirmAvailability && (
                      <button
                        type="button"
                        disabled={confirmingAvailability}
                        onClick={handleConfirmAvailability}
                        className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {confirmingAvailability ? 'Refreshing…' : 'Confirm Available Today (24h)'}
                      </button>
                    )}
                  </div>

                  {(inquirySent || scheduledVisit) && (
                    <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs">
                      {inquirySent && (
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-emerald-200">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          <span>Inquiry delivered to {property.owner?.name || ownerType}.</span>
                        </div>
                      )}
                      {scheduledVisit && (
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-emerald-200">
                          <Calendar className="h-4 w-4 shrink-0 text-emerald-400" />
                          <span>
                            Visit confirmed: <strong>{scheduledVisit.preferredDate}</strong> · {scheduledVisit.timeSlot}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-white/12 bg-[#121715] p-6">
                  <h2 className="font-display mb-3 text-lg font-medium text-white">Verified Location</h2>
                  <div className="mb-3 h-60 overflow-hidden rounded-2xl">
                    <PropertyMap properties={[property]} center={[property.latitude, property.longitude]} zoom={15} />
                  </div>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-[#A1ABA5]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6E7872]" />
                    <span>{property.address || `${property.locality}, ${property.city}`}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#121715] p-4">
                  <div className="text-xs leading-relaxed text-[#A1ABA5]">
                    <span className="block font-semibold text-white">Visited and saw something off?</span>
                    Report discrepancies to trigger re-verification.
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F4F5F3] transition-colors hover:border-red-400/35 hover:text-red-300"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>

        {similarProperties.length > 0 && (
          <div className="mx-auto mb-16 max-w-7xl px-4 sm:px-6 lg:px-10">
            <h2 className="font-display mb-6 text-2xl font-light tracking-tight text-white">
              Similar verified homes in <span className="font-medium">{property.city}</span>
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {similarProperties.map((similarProp) => (
                <PropertyCard key={similarProp.id} property={similarProp} />
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />

      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-white/10 bg-[#0B0E0D]/95 p-4 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={openContactModal}
          className="flex-1 rounded-full bg-[#F4F5F3] py-3 text-sm font-semibold text-[#0B0E0D]"
        >
          Contact {ownerType}
        </button>
        <button
          type="button"
          onClick={() => setIsVisitModalOpen(true)}
          aria-label="Schedule Physical Visit"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F4F5F3]"
        >
          <Calendar className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={saved ? 'Remove from saved' : 'Save property'}
          className={`flex h-12 w-12 items-center justify-center rounded-full border ${
            saved ? 'border-red-400/35 bg-red-500/15 text-red-400' : 'border-white/15 bg-white/5 text-[#A1ABA5]'
          }`}
        >
          <Heart className={`h-5 w-5 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Contact Owner / Lister Modal */}
      {isContactModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setIsContactModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            className="animate-fade-in relative my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#121715] p-6 text-[#F4F5F3] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)] sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsContactModalOpen(false)}
              aria-label="Close contact dialog"
              className="absolute right-5 top-5 rounded-full p-2 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              Direct Inquiry
            </p>
            <h3 id="contact-modal-title" className="font-display mt-1 pr-8 text-xl font-medium text-white">
              Contact {property.owner?.name || ownerType}
            </h3>

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0B0E0D] p-3">
              {property.images?.[0] && (
                <img
                  src={property.images[0]}
                  alt={property.title}
                  className="h-12 w-14 shrink-0 rounded-xl object-cover border border-white/10"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{property.title}</p>
                <p className="truncate text-[11px] text-[#A1ABA5]">
                  {property.locality}, {property.city} · {formatFullPrice(property.price, property.listingType)}
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-300">
                  Trust Score {property.trustScore?.total || 0}/100 · {ownerType}
                </p>
              </div>
            </div>

            {hasVisiblePhone && (
              <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0E0D] px-4 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-semibold text-[#F4F5F3]">
                  <Phone className="h-3.5 w-3.5 text-emerald-400" />
                  {rawPhone}
                </span>
                <a
                  href={`tel:${rawPhone.replace(/[^+\d]/g, '')}`}
                  className="rounded-full bg-white/10 px-3 py-1 font-semibold text-white hover:bg-white/20"
                >
                  Call Now
                </a>
              </div>
            )}

            <form onSubmit={handleContactSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={resolvedContactName}
                  onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98XXX XXXXX"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={resolvedContactEmail}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                  Message *
                </label>
                <textarea
                  rows={3}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsContactModalOpen(false)}
                  className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#F4F5F3] hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-6 py-2.5 text-sm font-semibold text-[#0B0E0D] hover:bg-white disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{contactSubmitting ? 'Sending…' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Schedule Physical Visit Modal */}
      {isVisitModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setIsVisitModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="visit-modal-title"
            className="animate-fade-in relative my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#121715] p-6 text-[#F4F5F3] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)] sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsVisitModalOpen(false)}
              aria-label="Close schedule visit dialog"
              className="absolute right-5 top-5 rounded-full p-2 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              In-Person Walkthrough
            </p>
            <h3 id="visit-modal-title" className="font-display mt-1 pr-8 text-xl font-medium text-white">
              Schedule Physical Visit
            </h3>

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0B0E0D] p-3">
              {property.images?.[0] && (
                <img
                  src={property.images[0]}
                  alt={property.title}
                  className="h-12 w-14 shrink-0 rounded-xl object-cover border border-white/10"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{property.title}</p>
                <p className="truncate text-[11px] text-[#A1ABA5]">
                  {property.address || `${property.locality}, ${property.city}`}
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-300">
                  Hosted by {property.owner?.name || ownerType} · Availability {availability.label}
                </p>
              </div>
            </div>

            <form onSubmit={handleVisitSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={visitForm.preferredDate}
                    onChange={(e) => setVisitForm((p) => ({ ...p, preferredDate: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                    Visitor Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={resolvedVisitName}
                    onChange={(e) => setVisitForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                  Preferred Time Slot *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {VISIT_TIME_SLOTS.map((slot) => {
                    const isBooked = bookedSlots.includes(slot);
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setVisitForm((p) => ({ ...p, timeSlot: slot }))}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                          isBooked
                            ? 'cursor-not-allowed border-white/8 bg-white/[0.02] text-[#6E7872] line-through'
                            : visitForm.timeSlot === slot
                              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/10 bg-[#0B0E0D] text-[#A1ABA5] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {slot}{isBooked ? ' (Booked)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98XXX XXXXX"
                  value={visitForm.phone}
                  onChange={(e) => setVisitForm((p) => ({ ...p, phone: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                  Visit Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Inspect parking & society water supply"
                  value={visitForm.notes}
                  onChange={(e) => setVisitForm((p) => ({ ...p, notes: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsVisitModalOpen(false)}
                  className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#F4F5F3] hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={visitSubmitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F4F5F3] px-6 py-2.5 text-sm font-semibold text-[#0B0E0D] hover:bg-white disabled:opacity-50"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{visitSubmitting ? 'Booking…' : 'Confirm Visit'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        propertyId={property.id}
        propertyTitle={property.title}
        propertyLocation={`${property.locality}, ${property.city}`}
      />
    </div>
  );
};

export default PropertyDetail;
