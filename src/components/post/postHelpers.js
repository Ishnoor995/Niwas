export const POST_FIELD_CLASS =
  'w-full rounded-xl border border-white/12 bg-[#0B0E0D] px-3.5 py-2.5 text-sm text-[#F4F5F3] placeholder:text-[#6E7872] focus:border-emerald-400/50 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-colors';

export const CITY_COORDINATES = {
  Chandigarh: [30.7333, 76.7794],
  Mohali: [30.7046, 76.7179],
  Panchkula: [30.6942, 76.8606],
  Jalandhar: [31.326, 75.5762],
  'Delhi NCR': [28.6139, 77.209],
  Noida: [28.5355, 77.391],
  Gurgaon: [28.4595, 77.0266],
  Bangalore: [12.9716, 77.5946],
  Mumbai: [19.076, 72.8777],
  Zirakpur: [30.6425, 76.8173],
};

export const REQUIRED_PHOTO_SLOTS = [
  { key: 'exterior', label: 'Exterior / Entrance', hint: 'Include the 4-char challenge code visibly in frame' },
  { key: 'living', label: 'Living Area', hint: 'Wide angle of hall / main living space' },
  { key: 'kitchen', label: 'Kitchen', hint: 'Counters, sink & natural lighting' },
  { key: 'bedroom', label: 'Bedroom', hint: 'Primary bedroom space' },
  { key: 'bathroom', label: 'Bathroom', hint: 'Washroom & fittings' },
];

export const VISIT_TIME_SLOTS = ['10:00 AM', '12:00 PM', '03:00 PM', '05:30 PM'];

export function generateChallengeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every((n) => Number.isFinite(Number(n)))) return null;
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function computeFileSha256(file) {
  if (typeof window !== 'undefined' && window.crypto?.subtle && file?.arrayBuffer) {
    const buffer = await file.arrayBuffer();
    const digest = await window.crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${file?.name || 'img'}-${file?.size || 0}`;
}

export function getExpectedVerificationTier(formData) {
  const photos = formData.photos || [];
  const hasMinPhotos = photos.length >= 5;
  const allLivePhotos = hasMinPhotos && photos.every((p) => p.captured_live);
  const hasGeo = Boolean(formData.latitude && formData.longitude);
  const roleNeedsAuth = formData.ownerRole !== 'Owner';
  const identityOk =
    Boolean(formData.phoneVerified && formData.kycVerified && formData.selfieVerified) &&
    (!roleNeedsAuth || Boolean(formData.ownerAuthorized));

  if (!identityOk) {
    return {
      level: 0,
      statusLabel: 'Pending verification',
      badgeLabel: 'Complete identity & phone checks for Level 1',
    };
  }
  if (hasGeo && allLivePhotos) {
    return {
      level: 2,
      statusLabel: formData.visitPreferredDate ? 'Pending verification -> Live (Level 2) / Level 3 after visit' : 'Live (Level 2)',
      badgeLabel: 'Owner identity verified + live GPS photos (Level 2)',
    };
  }
  return {
    level: 1,
    statusLabel: formData.visitPreferredDate ? 'Pending verification -> Live (Level 1) / Level 3 after visit' : 'Live (Level 1)',
    badgeLabel: 'Owner identity verified (Level 1)',
  };
}

export function validateStep(stepNumber, formData, resolvedOwnerName, resolvedOwnerEmail) {
  const errors = {};

  if (stepNumber === 1) {
    if (!formData.propertyType) errors.propertyType = 'Please select a property type.';
    if (!Number.isFinite(Number(formData.area)) || Number(formData.area) <= 0) {
      errors.area = 'Enter built-up area in sq ft (> 0).';
    }
    if (!Number.isFinite(Number(formData.price)) || Number(formData.price) <= 0) {
      errors.price = 'Enter asking price in INR (> 0).';
    }
    if (!formData.title || formData.title.trim().length < 8) {
      errors.title = 'Enter a descriptive listing title (minimum 8 characters).';
    }
  }

  if (stepNumber === 2) {
    if (!formData.city) errors.city = 'Select a city.';
    if (!formData.locality || formData.locality.trim().length < 2) {
      errors.locality = 'Enter the sector or locality.';
    }
    if (!formData.pincode || !/^[1-9]\d{5}$/.test(formData.pincode.trim())) {
      errors.pincode = 'Enter a valid 6-digit Indian pincode.';
    }
    if (!formData.latitude || !formData.longitude) {
      errors.pin = 'Drop the property location pin on the map.';
    }
  }

  if (stepNumber === 3) {
    if ((formData.photos || []).length < 5) {
      errors.photos = `Add at least 5 photos (${(formData.photos || []).length}/5 added across property spaces).`;
    }
    const missingRequiredCats = REQUIRED_PHOTO_SLOTS.filter(
      (slot) => !(formData.photos || []).some((p) => p.label === slot.label)
    );
    if (missingRequiredCats.length > 0 && !errors.photos) {
      errors.photos = `Missing required rooms: ${missingRequiredCats.map((s) => s.label).join(', ')}.`;
    }
    if (!formData.challengeCodeConfirmed) {
      errors.challengeCode = 'Confirm your entrance photo shows the 4-character verification code.';
    }
  }

  if (stepNumber === 4) {
    if (!resolvedOwnerName || resolvedOwnerName.trim().length < 2) {
      errors.ownerName = 'Full legal name is required.';
    }
    if (!formData.ownerPhone || formData.ownerPhone.replace(/\D/g, '').length < 10) {
      errors.ownerPhone = 'Enter a valid 10-digit phone number.';
    } else if (!formData.phoneVerified) {
      errors.phoneOtp = 'Verify your mobile number via OTP.';
    }
    if (!resolvedOwnerEmail || !resolvedOwnerEmail.includes('@')) {
      errors.ownerEmail = 'Enter a valid email address.';
    }
    if (!formData.dpdpConsent) {
      errors.dpdpConsent = 'Please accept the DPDP privacy & consent notice.';
    }
    if (!formData.kycVerified || !formData.selfieVerified) {
      errors.kyc = 'Complete Aadhaar/PAN eKYC and live selfie liveness verification.';
    }
    if (formData.ownerRole !== 'Owner' && !formData.ownerAuthorized) {
      errors.ownerAuth = `Actual property owner authorization via OTP or e-sign is required for ${formData.ownerRole}.`;
    }
  }

  if (stepNumber === 5) {
    if (!formData.visitPreferredDate) {
      errors.visitDate = 'Select a preferred in-person verifier visit date.';
    }
    if (!formData.visitTimeSlot) {
      errors.visitSlot = 'Select a visit time slot.';
    }
    if (!formData.visitConsent) {
      errors.visitConsent = 'Consent to in-person visit & doorstep paper sighting is required.';
    }
    if (!formData.ownerDeclarationAccepted) {
      errors.ownerDeclaration = 'You must accept the truthful ownership & anti-fraud declaration.';
    }
  }

  return errors;
}
