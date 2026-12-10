import crypto from 'node:crypto';
import { OwnerVerification, Property, VerificationHistory, VerifierVisit } from '../models.js';
import { calculateTrustScore } from '../../src/utils/trustScore.js';
import { apiError, escapeRegex, toPublicProperty, withPropertyId } from '../utils/http.js';
import { evaluateListingFraudSignals } from './fraud.service.js';
import { clearUserDraft } from './verification.service.js';
import {
  VALID_LISTING_TYPES,
  validatePropertyCreate,
  validatePropertyPatch,
} from '../validators/property.validator.js';

function assertOwnerOrAdmin(property, user, message = 'You do not have permission to modify this property.') {
  if (!property) throw apiError('Property not found.', 404);
  if (!user) throw apiError('Sign in to continue.', 401);
  const isOwner =
    (property.ownerUserId && property.ownerUserId === user._id?.toString()) ||
    (property.owner?.email && user.email && property.owner.email.toLowerCase() === user.email.toLowerCase());
  if (!isOwner && user.role !== 'admin') {
    throw apiError(message, 403);
  }
}

export function buildPropertyFilter(query = {}) {
  const filter = { status: 'published' };

  if (query.city) {
    filter.city = new RegExp(`^${escapeRegex(String(query.city).trim())}$`, 'i');
  }
  if (query.listingType && VALID_LISTING_TYPES.has(query.listingType)) {
    filter.listingType = query.listingType;
  }
  if (query.propertyType) {
    filter.propertyType = String(query.propertyType).trim();
  }
  if (query.bedrooms !== undefined && query.bedrooms !== '') {
    const cleanBed = String(query.bedrooms).trim();
    if (cleanBed.endsWith('+')) {
      const minBeds = Number(cleanBed.slice(0, -1));
      if (Number.isFinite(minBeds)) filter.bedrooms = { $gte: minBeds };
    } else if (Number.isFinite(Number(cleanBed))) {
      filter.bedrooms = Number(cleanBed);
    }
  }

  const minPrice = Number(query.minPrice);
  const maxPrice = Number(query.maxPrice);
  if (
    (query.minPrice !== undefined && query.minPrice !== '' && Number.isFinite(minPrice)) ||
    (query.maxPrice !== undefined && query.maxPrice !== '' && Number.isFinite(maxPrice))
  ) {
    filter.price = {};
    if (query.minPrice !== '' && Number.isFinite(minPrice)) filter.price.$gte = minPrice;
    if (query.maxPrice !== '' && Number.isFinite(maxPrice)) filter.price.$lte = maxPrice;
  }

  const minTrust = Number(query.minTrust);
  if (query.verifiedOnly === 'true') {
    filter['trustScore.total'] = { $gte: 70 };
  } else if (query.minTrust !== undefined && query.minTrust !== '' && Number.isFinite(minTrust)) {
    filter['trustScore.total'] = { $gte: Math.max(0, Math.min(100, minTrust)) };
  }

  if (query.ownerVerified === 'true') filter['verification.ownerVerified.status'] = 'verified';
  if (query.documentsChecked === 'true') filter['verification.documentsReviewed.checked'] = { $gt: 0 };
  if (query.availableToday === 'true') {
    filter.availabilityStatus = 'available';
    filter['verification.availabilityVerified.date'] = {
      $gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
    };
  }

  const north = Number(query.north);
  const south = Number(query.south);
  const east = Number(query.east);
  const west = Number(query.west);
  if (
    [north, south, east, west].every((v, idx) =>
      [query.north, query.south, query.east, query.west][idx] !== undefined &&
      [query.north, query.south, query.east, query.west][idx] !== '' &&
      Number.isFinite(v)
    )
  ) {
    filter.latitude = { $gte: Math.min(south, north), $lte: Math.max(south, north) };
    filter.longitude = { $gte: Math.min(west, east), $lte: Math.max(west, east) };
  }

  if (query.search?.trim()) {
    const term = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
    filter.$or = [{ city: term }, { locality: term }, { title: term }];
  }

  return filter;
}

export async function listProperties(query = {}) {
  const page = Math.max(1, Math.min(Number(query.page) || 1, 1000));
  const limit = Math.max(1, Math.min(Number(query.limit) || 100, 100));
  const sortOptions = {
    newest: { lastVerifiedAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    'trust-score': { 'trustScore.total': -1 },
    relevance: { 'trustScore.total': -1 },
  };
  const sort = sortOptions[query.sort] || sortOptions.relevance;
  const filter = buildPropertyFilter(query);

  const [items, total] = await Promise.all([
    Property.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Property.countDocuments(filter),
  ]);

  return {
    items: items.map(toPublicProperty),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getMarketplaceSummary() {
  const published = await Property.find({ status: 'published' }).lean();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const cityMap = new Map();
  const byListingType = { buy: 0, rent: 0, commercial: 0 };
  let trustSum = 0;
  let verifiedCount = 0;
  let availableTodayCount = 0;

  for (const prop of published) {
    const score = prop.trustScore?.total || 0;
    trustSum += score;
    if (score >= 70) verifiedCount += 1;

    const availDate = prop.verification?.availabilityVerified?.date
      ? Date.parse(prop.verification.availabilityVerified.date)
      : NaN;
    if (prop.availabilityStatus === 'available' && Number.isFinite(availDate) && availDate >= cutoff) {
      availableTodayCount += 1;
    }

    if (prop.listingType in byListingType) {
      byListingType[prop.listingType] += 1;
    }

    const cityName = prop.city || 'Other';
    const current = cityMap.get(cityName) || { city: cityName, count: 0, trustTotal: 0 };
    current.count += 1;
    current.trustTotal += score;
    cityMap.set(cityName, current);
  }

  return {
    totalPublished: published.length,
    verifiedCount,
    availableTodayCount,
    averageTrustScore: published.length ? Math.round(trustSum / published.length) : 0,
    byListingType,
    cities: Array.from(cityMap.values())
      .map((c) => ({
        city: c.city,
        count: c.count,
        avgTrust: Math.round(c.trustTotal / c.count),
      }))
      .sort((a, b) => b.count - a.count),
  };
}

export async function getPropertyById(id, viewerUser = null) {
  const property = await Property.findById(id).lean();
  if (!property) throw apiError('Property not found.', 404);

  const isPrivileged =
    viewerUser &&
    (viewerUser.role === 'admin' ||
      (property.ownerUserId && property.ownerUserId === viewerUser._id?.toString()) ||
      (property.owner?.email &&
        viewerUser.email &&
        property.owner.email.toLowerCase() === viewerUser.email.toLowerCase()));

  if (property.status !== 'published' && !isPrivileged) {
    throw apiError('Property not found.', 404);
  }

  return isPrivileged ? withPropertyId(property) : toPublicProperty(property);
}

export async function createPropertyListing(payload, user) {
  const data = validatePropertyCreate(payload, user);
  const createdAt = new Date();
  const id = `listing-${crypto.randomUUID()}`;

  // Inspect linked owner_verification session if created in Step 4
  let ownerVer = null;
  if (data.ownerVerificationId) {
    ownerVer = await OwnerVerification.findById(data.ownerVerificationId);
    if (ownerVer && ownerVer.user_id === user._id?.toString()) {
      ownerVer.listing_id = id;
      await ownerVer.save();
    }
  }

  const hasLivePhotos = data.photos.filter((p) => p.captured_live).length >= 5;
  const hasAnyMinimumPhotos = data.photos.length >= 5;
  const hasGeoPin = Number.isFinite(data.latitude) && Number.isFinite(data.longitude);
  const ownerAuthOk =
    data.ownerRole === 'Owner' || Boolean(ownerVer?.owner_authorization?.confirmed);
  const ownerKycOk = Boolean(ownerVer?.kyc_verified && ownerVer?.phone_verified && ownerAuthOk);

  let initialLevel = 0;
  if (ownerKycOk) {
    initialLevel = 1;
    if (hasGeoPin && hasLivePhotos) initialLevel = 2;
  } else if (hasGeoPin && hasAnyMinimumPhotos && data.photos.some((p) => p.captured_live)) {
    initialLevel = 1;
  }

  const fraudFlags = await evaluateListingFraudSignals({
    listingData: { ...data, _id: id },
    user,
  });

  const verificationState = {
    propertyExists: { status: 'pending' },
    locationVerified: hasGeoPin
      ? {
          status: hasLivePhotos ? 'verified' : 'pending',
          date: hasLivePhotos ? createdAt : null,
          method: hasLivePhotos ? 'Live GPS photo match' : 'Map pin dropped — pending field check',
        }
      : { status: 'pending' },
    availabilityVerified: { status: 'verified', date: createdAt, confirmedBy: data.ownerRole },
    ownerVerified: ownerKycOk
      ? {
          status: 'verified',
          date: ownerVer.verified_at || createdAt,
          method: 'eKYC & live selfie',
        }
      : { status: 'pending' },
    photosVerified: hasLivePhotos
      ? {
          status: 'verified',
          date: createdAt,
          capturedBy: 'Owner Live Camera',
          count: data.photos.length,
        }
      : {
          status: 'pending',
          count: data.photos.length,
        },
    // Papers are NEVER uploaded — verified only at in-person doorstep visit
    documentsReviewed: {
      total: 3,
      checked: 0,
      items: [
        { name: 'Identity Proof (Physical Sighting Required)', status: 'pending', date: null },
        { name: 'Sale Deed / Allotment Letter (Physical Sighting Required)', status: 'pending', date: null },
        { name: 'Latest Tax Receipt / Electricity Bill (Physical Sighting Required)', status: 'pending', date: null },
      ],
    },
  };

  const property = new Property({
    _id: id,
    id,
    title: data.title,
    price: data.price,
    city: data.city,
    locality: data.locality,
    society_name: data.society_name,
    pincode: data.pincode,
    address: data.address,
    latitude: data.latitude,
    longitude: data.longitude,
    location: data.location,
    propertyType: data.propertyType,
    listingType: data.listingType,
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    area: data.area,
    facing: data.facing,
    age: data.age,
    furnishing: data.furnishing,
    description: data.description,
    amenities: data.amenities,
    images: data.images,
    photos: data.photos,
    entrance_challenge_code: data.entrance_challenge_code,
    owner: {
      ...data.owner,
      verified: ownerKycOk || Boolean(user.verified),
    },
    ownerUserId: data.ownerUserId,
    verification: verificationState,
    verification_level: initialLevel,
    papers_sighted: false,
    fraud_flags: fraudFlags,
    availabilityStatus: 'pending',
    status: 'pending',
    createdAt,
    verificationHistory: [
      {
        date: createdAt,
        event: 'Submitted — Pending verification',
        detail: `No documents uploaded. Scheduled for in-person paper sighting (${data.ownerRole}).`,
        status: 'pending',
        verifier: user.name,
      },
    ],
  });

  property.trustScore = calculateTrustScore(property.verification, property.createdAt);
  await property.save();

  // Create assigned verifier visit if scheduled in Step 5
  let scheduledVisit = null;
  if (data.visitSchedule?.preferredDate && data.visitSchedule?.timeSlot) {
    const visit = await VerifierVisit.create({
      listing_id: id,
      verifier_id: null,
      owner_user_id: user._id?.toString(),
      scheduled_at: {
        preferredDate: String(data.visitSchedule.preferredDate).slice(0, 10),
        timeSlot: String(data.visitSchedule.timeSlot),
      },
      checklist: {
        owner_identity_matches_selfie: false,
        papers_sighted: false,
        name_on_papers_matches_owner: false,
        property_matches_listing: false,
        geo_photo_within_100m: false,
      },
      geo_photos: [],
      notes: 'Pending Niwas field verifier assignment.',
      audit_flag: fraudFlags.length > 0,
      visit_fee: { tier: 'Level 3', amount_inr: 999, status: 'waived_launch' },
      owner_declaration: {
        accepted: data.ownerDeclarationAccepted,
        timestamp: createdAt.toISOString(),
      },
      status: 'scheduled',
    });
    scheduledVisit = visit.toObject ? visit.toObject() : visit;
  }

  await clearUserDraft(user).catch(() => {});

  await VerificationHistory.create({
    propertyId: property.id || property._id,
    propertyTitle: property.title,
    event: 'Listing submitted (Pending verification)',
    detail: `Expected tier: Level ${initialLevel}. Fraud flags: ${fraudFlags.length}. Papers sighted at physical visit only.`,
    status: 'pending',
    verifierId: user._id,
    verifierName: user.name,
  });

  return {
    property: withPropertyId(property.toObject()),
    visit: scheduledVisit,
    fraudFlags,
  };
}

export async function updatePropertyListing(id, payload, user) {
  const property = await Property.findById(id);
  assertOwnerOrAdmin(property, user);

  const updates = validatePropertyPatch(payload);
  if (Object.keys(updates).length === 0) {
    throw apiError('Provide at least one field to update.');
  }

  Object.assign(property, updates);
  property.verificationHistory = property.verificationHistory || [];
  property.verificationHistory.push({
    date: new Date(),
    event: 'Listing details updated',
    detail: `Updated fields: ${Object.keys(updates).join(', ')}.`,
    status: property.status,
    verifier: user.name,
  });

  await property.save();

  await VerificationHistory.create({
    propertyId: property.id || property._id,
    propertyTitle: property.title,
    event: 'Listing updated',
    detail: `${user.name} updated ${Object.keys(updates).join(', ')}.`,
    status: property.status,
    verifierId: user._id,
    verifierName: user.name,
  });

  return withPropertyId(property.toObject());
}

export async function confirmPropertyAvailability(id, user) {
  const property = await Property.findById(id);
  assertOwnerOrAdmin(property, user, 'Only the listing owner or an administrator can confirm availability.');

  const now = new Date();
  property.availabilityStatus = 'available';
  property.lastVerifiedAt = now;
  property.verification = property.verification || {};
  property.verification.availabilityVerified = {
    status: 'verified',
    date: now,
    confirmedBy: user.role === 'admin' ? 'Administrator' : 'Owner',
    notes: 'Freshness check confirmed for the next 24h window.',
  };
  property.trustScore = calculateTrustScore(property.verification, property.createdAt);
  property.verificationHistory = property.verificationHistory || [];
  property.verificationHistory.push({
    date: now,
    event: 'Availability confirmed',
    detail: `Marked available today by ${user.name}.`,
    status: 'verified',
    verifier: user.name,
  });

  await property.save();

  await VerificationHistory.create({
    propertyId: property.id || property._id,
    propertyTitle: property.title,
    event: 'Availability confirmed',
    detail: `24h availability freshness renewed by ${user.name}.`,
    status: 'verified',
    verifierId: user._id,
    verifierName: user.name,
  });

  return withPropertyId(property.toObject());
}

export async function deletePropertyListing(id, user) {
  const property = await Property.findById(id).lean();
  assertOwnerOrAdmin(property, user, 'Only the listing owner or an administrator can remove this listing.');

  await Property.deleteOne({ _id: property._id || id });
  await VerificationHistory.create({
    propertyId: property._id || id,
    propertyTitle: property.title,
    event: 'Listing removed',
    detail: `${user.name} removed listing from the marketplace.`,
    status: 'rejected',
    verifierId: user._id,
    verifierName: user.name,
  });

  return { deleted: true, id: property._id || id };
}
