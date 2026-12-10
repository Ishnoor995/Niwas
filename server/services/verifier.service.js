import { OwnerVerification, Property, VerificationHistory, VerifierVisit } from '../models.js';
import { calculateTrustScore } from '../../src/utils/trustScore.js';
import { apiError, BADGE_EXPIRY_DAYS, formatShortDate, withPropertyId } from '../utils/http.js';
import { decryptText } from '../utils/crypto.js';
import { haversineDistanceMeters } from './fraud.service.js';

export async function listVerifierVisits({ filter = 'all' } = {}) {
  const [visits, properties, ownerVerifications] = await Promise.all([
    VerifierVisit.find().sort({ createdAt: -1 }).limit(200).lean(),
    Property.find().lean(),
    OwnerVerification.find().lean(),
  ]);

  const propById = new Map(properties.map((p) => [p._id || p.id, withPropertyId(p)]));
  const ovByListing = new Map();
  const ovByUser = new Map();
  for (const ov of ownerVerifications) {
    if (ov.listing_id) ovByListing.set(ov.listing_id, ov);
    if (ov.user_id && !ovByUser.has(ov.user_id)) ovByUser.set(ov.user_id, ov);
  }

  const enriched = visits
    .map((visit) => {
      const property = propById.get(visit.listing_id) || null;
      const ov =
        ovByListing.get(visit.listing_id) ||
        ovByUser.get(visit.owner_user_id || property?.ownerUserId) ||
        null;

      return {
        ...visit,
        id: visit.id || visit._id,
        listing: property
          ? {
              id: property.id,
              title: property.title,
              city: property.city,
              locality: property.locality,
              address: property.address,
              latitude: property.latitude,
              longitude: property.longitude,
              price: property.price,
              listingType: property.listingType,
              status: property.status,
              lifecycle_status: property.lifecycle_status,
              verification_level: property.verification_level,
              images: property.images,
              fraud_flags: property.fraud_flags || [],
            }
          : null,
        owner_verification: ov
          ? {
              id: ov.id || ov._id,
              user_id: ov.user_id,
              role: ov.role,
              phone_verified: ov.phone_verified,
              kyc_verified: ov.kyc_verified,
              verified_name: decryptText(ov.verified_name),
              selfie_match_score: ov.selfie_match_score,
              provider_ref: ov.provider_ref,
              verified_at: ov.verified_at,
              selfie_preview: ov.selfie_preview,
              owner_authorization: ov.owner_authorization,
            }
          : null,
      };
    })
    .filter((item) => {
      if (filter === 'scheduled') return item.status === 'scheduled' || item.status === 'in_progress';
      if (filter === 'completed') return item.status === 'completed';
      if (filter === 'audit') return Boolean(item.audit_flag);
      return true;
    });

  return { items: enriched };
}

export async function completeVerifierVisit(visitId, payload = {}, verifierUser) {
  if (Array.isArray(payload.documentFiles) || Array.isArray(payload.documents)) {
    throw apiError(
      'Verifiers must NOT photograph, copy, or upload property documents. Store checklist verification outcomes only.'
    );
  }

  const visit = await VerifierVisit.findById(visitId);
  if (!visit) throw apiError('Verifier visit assignment not found.', 404);

  const checklistInput = payload.checklist || {};
  const requiredBooleans = [
    'owner_identity_matches_selfie',
    'papers_sighted',
    'name_on_papers_matches_owner',
    'property_matches_listing',
    'geo_photo_within_100m',
  ];

  const checklist = {};
  for (const key of requiredBooleans) {
    checklist[key] = Boolean(checklistInput[key]);
  }

  const allChecksPassed = Object.values(checklist).every(Boolean);
  if (!allChecksPassed) {
    throw apiError('All 5 physical inspection checklist confirmations must pass to complete Level 3 verification.');
  }

  const property = await Property.findById(visit.listing_id);
  if (!property) throw apiError('Linked property listing not found.', 404);

  const incomingPhotos = Array.isArray(payload.geo_photos) ? payload.geo_photos : [];
  if (incomingPhotos.length === 0) {
    throw apiError('Capture at least one geo-tagged property photo within 100 m of the listing pin.');
  }

  const propLat = Number(property.latitude ?? property.location?.lat);
  const propLng = Number(property.longitude ?? property.location?.lng);
  const geoPhotos = incomingPhotos.slice(0, 6).map((photo) => {
    const pLat = Number(photo?.lat);
    const pLng = Number(photo?.lng);
    const distance =
      Number.isFinite(propLat) && Number.isFinite(propLng) && Number.isFinite(pLat) && Number.isFinite(pLng)
        ? haversineDistanceMeters(propLat, propLng, pLat, pLng)
        : Number(photo?.distance_meters ?? 0);

    if (distance !== null && distance > 100) {
      throw apiError(
        `Geo-tagged photo location is ${distance} m from listing pin (maximum allowed: 100 m).`
      );
    }

    return {
      url: String(photo.url || '').startsWith('/uploads/images/') ? photo.url : undefined,
      lat: Number.isFinite(pLat) ? pLat : propLat,
      lng: Number.isFinite(pLng) ? pLng : propLng,
      distance_meters: distance ?? 0,
      timestamp: photo.timestamp || new Date().toISOString(),
    };
  });

  if (geoPhotos.some((p) => !p.url)) {
    throw apiError('All geo-tagged field photos must be uploaded via /api/uploads/images.');
  }

  const now = new Date();
  const hasFraudFlags = (property.fraud_flags || []).length > 0;
  // Flag ~20% random sample of completed visits (or any listing with fraud flags) for second-verifier QA audit
  const auditFlag = Boolean(hasFraudFlags || payload.forceAuditFlag || Math.random() < 0.2);

  visit.verifier_id = verifierUser._id?.toString();
  visit.verifier_name = verifierUser.name;
  visit.completed_at = now.toISOString();
  visit.checklist = checklist;
  visit.geo_photos = geoPhotos;
  visit.notes = typeof payload.notes === 'string' ? payload.notes.trim().slice(0, 1500) : '';
  visit.audit_flag = auditFlag;
  visit.status = 'completed';
  await visit.save();

  // Upgrade listing to Level 3 Verified — outcomes ONLY, never document files!
  const expiryDate = new Date(now.getTime() + BADGE_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
  property.status = 'published';
  property.verification_level = 3;
  property.papers_sighted = true;
  property.papers_sighted_at = now.toISOString();
  property.lastVerifiedAt = now.toISOString();
  property.badge_expires_at = expiryDate.toISOString();
  property.availabilityStatus = 'available';

  property.verification = property.verification || {};
  property.verification.propertyExists = {
    status: 'verified',
    date: now.toISOString(),
    verifier: verifierUser.name,
    method: 'On-site verifier inspection',
  };
  property.verification.locationVerified = {
    status: 'verified',
    date: now.toISOString(),
    method: `Geo-tagged field photo (${geoPhotos[0].distance_meters} m from pin)`,
  };
  property.verification.availabilityVerified = {
    status: 'verified',
    date: now.toISOString(),
    confirmedBy: 'Field Verifier',
  };
  property.verification.ownerVerified = {
    status: 'verified',
    date: now.toISOString(),
    method: 'Identity & selfie matched in person',
  };
  property.verification.photosVerified = {
    status: 'verified',
    date: now.toISOString(),
    capturedBy: 'Niwas Field Verifier',
    count: (property.photos || []).length + geoPhotos.length,
  };
  property.verification.documentsReviewed = {
    checked: 3,
    total: 3,
    items: [
      { name: 'Identity Proof (Sighted in person — no copy retained)', status: 'reviewed', date: now.toISOString() },
      { name: 'Sale Deed / Allotment Letter (Matched to verified owner)', status: 'reviewed', date: now.toISOString() },
      { name: 'Tax Receipt / Electricity Bill (Sighted in person)', status: 'reviewed', date: now.toISOString() },
    ],
  };

  property.owner = { ...(property.owner || {}), verified: true };
  property.trustScore = calculateTrustScore(property.verification, property.createdAt);

  const safeText = `Documents sighted and matched to owner on ${formatShortDate(now)}. Owner identity verified.`;
  property.verificationHistory = property.verificationHistory || [];
  property.verificationHistory.push({
    date: now.toISOString(),
    event: 'Verified (Level 3) — In-person visit completed',
    detail: safeText,
    status: 'verified',
    verifier: verifierUser.name,
  });
  await property.save();

  await VerificationHistory.create({
    propertyId: property._id || property.id,
    propertyTitle: property.title,
    event: 'Verified (Level 3) — In-person visit completed',
    detail: `${safeText}${auditFlag ? ' Flagged for second-verifier QA audit.' : ''}`,
    status: 'verified',
    verifierId: verifierUser._id,
    verifierName: verifierUser.name,
  });

  return {
    visit: visit.toObject ? visit.toObject() : visit,
    property: withPropertyId(property.toObject ? property.toObject() : property),
  };
}

export async function submitSecondVerifierAudit(visitId, { outcome, notes }, auditorUser) {
  if (!['confirmed', 'flagged'].includes(outcome)) {
    throw apiError('Choose audit outcome: confirmed or flagged.');
  }

  const visit = await VerifierVisit.findById(visitId);
  if (!visit) throw apiError('Visit not found.', 404);

  const now = new Date().toISOString();
  visit.second_verifier_audit = {
    audited_by_id: auditorUser._id?.toString(),
    audited_by_name: auditorUser.name,
    audited_at: now,
    outcome,
    notes: typeof notes === 'string' ? notes.trim().slice(0, 1000) : '',
  };
  visit.audit_flag = outcome === 'flagged';
  if (outcome === 'flagged') {
    visit.status = 'flagged';
  }
  await visit.save();

  const property = await Property.findById(visit.listing_id);
  if (property && outcome === 'flagged') {
    property.status = 'pending';
    property.verification_level = Math.min(2, property.verification_level || 2);
    await property.save();
  }

  await VerificationHistory.create({
    propertyId: visit.listing_id,
    propertyTitle: property?.title || `Visit ${visitId}`,
    event: `Second-verifier QA audit: ${outcome}`,
    detail: notes?.trim() || `Audited by ${auditorUser.name}.`,
    status: outcome === 'confirmed' ? 'verified' : 'failed',
    verifierId: auditorUser._id,
    verifierName: auditorUser.name,
  });

  return { visit: visit.toObject ? visit.toObject() : visit };
}
