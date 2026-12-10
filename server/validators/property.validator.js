import { apiError, optionalNumber } from '../utils/http.js';

export const VALID_LISTING_TYPES = new Set(['buy', 'rent', 'commercial']);
export const VALID_PROPERTY_STATUSES = new Set(['draft', 'pending', 'published', 'rejected', 'archived']);
export const VALID_AVAILABILITY_STATUSES = new Set([
  'available',
  'pending',
  'reported',
  'unknown',
  'unavailable',
]);
export const VALID_VERIFICATION_KEYS = new Set([
  'propertyExists',
  'locationVerified',
  'availabilityVerified',
  'ownerVerified',
  'photosVerified',
]);
export const VALID_VERIFICATION_STATUSES = new Set(['verified', 'pending', 'failed', 'expired']);
export const VALID_REPORT_STATUSES = new Set(['pending', 'investigating', 'confirmed', 'dismissed']);
export const VALID_INQUIRY_STATUSES = new Set(['new', 'contacted', 'completed', 'cancelled']);
export const VALID_VISIT_STATUSES = new Set(['pending', 'confirmed', 'completed', 'cancelled']);
export const VISIT_TIME_SLOTS = new Set(['10:00 AM', '12:00 PM', '03:00 PM', '05:30 PM']);
export const VALID_OWNER_ROLES = new Set(['Owner', 'Family member', 'Broker']);
export const REPORT_REASONS = new Set([
  'Property unavailable',
  'Incorrect price',
  'Incorrect property type',
  'Wrong location',
  'Misleading photos',
  'Property does not exist',
  'Suspicious lister',
  'Other',
]);

export function validatePropertyCreate(payload = {}, user) {
  if (
    (Array.isArray(payload.documents) && payload.documents.length > 0) ||
    (Array.isArray(payload.uploadedDocuments) && payload.uploadedDocuments.length > 0) ||
    payload.documentFiles
  ) {
    throw apiError(
      'Property documents must never be uploaded or stored. Original papers are sighted in person during the Niwas verifier visit.'
    );
  }

  const requiredText = ['title', 'city', 'locality', 'propertyType'];
  if (requiredText.some((key) => typeof payload[key] !== 'string' || !payload[key].trim())) {
    throw apiError('Title, city, locality, and property type are required.');
  }

  const price = Number(payload.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw apiError('Enter a valid property price.');
  }

  const listingType = String(payload.listingType || '').toLowerCase();
  if (!VALID_LISTING_TYPES.has(listingType)) {
    throw apiError('Choose a valid listing type.');
  }

  const latitude = optionalNumber(payload.latitude, { min: -90, max: 90 });
  if (Number.isNaN(latitude)) throw apiError('Latitude must be between -90 and 90.');
  const longitude = optionalNumber(payload.longitude, { min: -180, max: 180 });
  if (Number.isNaN(longitude)) throw apiError('Longitude must be between -180 and 180.');

  const bedrooms = optionalNumber(payload.bedrooms, { min: 0, max: 100 });
  if (Number.isNaN(bedrooms)) throw apiError('Bedrooms must be between 0 and 100.');
  const bathrooms = optionalNumber(payload.bathrooms, { min: 0, max: 100 });
  if (Number.isNaN(bathrooms)) throw apiError('Bathrooms must be between 0 and 100.');
  const area = optionalNumber(payload.area, { min: 0 });
  if (Number.isNaN(area)) throw apiError('Area must be a positive number.');

  const pincode = typeof payload.pincode === 'string' ? payload.pincode.trim() : '';
  if (pincode && !/^[1-9]\d{5}$/.test(pincode)) {
    throw apiError('Enter a valid 6-digit Indian pincode.');
  }

  const rawPhotos = Array.isArray(payload.photos) ? payload.photos.slice(0, 12) : [];
  const rawImageUrls = Array.isArray(payload.images) ? payload.images.slice(0, 12) : [];
  const normalizedPhotos = [];

  for (const item of rawPhotos) {
    if (typeof item === 'string' && item.startsWith('/uploads/images/')) {
      normalizedPhotos.push({
        url: item,
        captured_live: false,
        timestamp: new Date().toISOString(),
      });
    } else if (item && typeof item === 'object' && typeof item.url === 'string' && item.url.startsWith('/uploads/images/')) {
      normalizedPhotos.push({
        url: item.url,
        hash: typeof item.hash === 'string' ? item.hash.slice(0, 128) : undefined,
        captured_live: Boolean(item.captured_live),
        gps:
          item.gps && Number.isFinite(Number(item.gps.lat)) && Number.isFinite(Number(item.gps.lng))
            ? { lat: Number(item.gps.lat), lng: Number(item.gps.lng) }
            : undefined,
        timestamp: item.timestamp || new Date().toISOString(),
        label: typeof item.label === 'string' ? item.label.slice(0, 60) : undefined,
      });
    }
  }

  for (const url of rawImageUrls) {
    if (typeof url === 'string' && url.startsWith('/uploads/images/') && !normalizedPhotos.some((p) => p.url === url)) {
      normalizedPhotos.push({
        url,
        captured_live: false,
        timestamp: new Date().toISOString(),
      });
    }
  }

  const ownerRoleRaw = payload.ownerRole || payload.ownerType || 'Owner';
  const ownerRole = VALID_OWNER_ROLES.has(ownerRoleRaw)
    ? ownerRoleRaw
    : ownerRoleRaw === 'Broker'
      ? 'Broker'
      : ownerRoleRaw === 'Family member'
        ? 'Family member'
        : 'Owner';

  const city = payload.city.trim().slice(0, 80);
  const locality = payload.locality.trim().slice(0, 120);
  const societyName = typeof payload.societyName === 'string' ? payload.societyName.trim().slice(0, 120) : '';
  const address = typeof payload.address === 'string' ? payload.address.trim().slice(0, 500) : '';

  return {
    title: payload.title.trim().slice(0, 160),
    price,
    city,
    locality,
    society_name: societyName,
    pincode,
    address,
    latitude,
    longitude,
    location: {
      lat: latitude,
      lng: longitude,
      address,
      city,
      locality,
      society_name: societyName,
      pincode,
    },
    propertyType: payload.propertyType.trim().slice(0, 80),
    listingType,
    bedrooms,
    bathrooms,
    area,
    facing: typeof payload.facing === 'string' ? payload.facing.trim().slice(0, 40) : undefined,
    age: typeof payload.age === 'string' ? payload.age.trim().slice(0, 40) : undefined,
    furnishing: typeof payload.furnishing === 'string' ? payload.furnishing.trim().slice(0, 40) : undefined,
    description: typeof payload.description === 'string' ? payload.description.slice(0, 5000) : '',
    amenities: Array.isArray(payload.amenities)
      ? payload.amenities.filter((item) => typeof item === 'string').slice(0, 40)
      : [],
    images: normalizedPhotos.map((p) => p.url),
    photos: normalizedPhotos,
    entrance_challenge_code:
      typeof payload.entranceChallengeCode === 'string'
        ? payload.entranceChallengeCode.trim().slice(0, 8)
        : undefined,
    ownerRole,
    ownerVerificationId:
      typeof payload.ownerVerificationId === 'string' ? payload.ownerVerificationId.trim() : undefined,
    visitSchedule: payload.visitSchedule && typeof payload.visitSchedule === 'object' ? payload.visitSchedule : null,
    ownerDeclarationAccepted: Boolean(payload.ownerDeclarationAccepted),
    owner: {
      name: (typeof payload.ownerName === 'string' && payload.ownerName.trim()) || user.name,
      email: user.email,
      phone: typeof payload.ownerPhone === 'string' ? payload.ownerPhone.trim().slice(0, 30) : '',
      type: ownerRole,
      verified: Boolean(user.verified),
    },
    ownerUserId: user._id,
  };
}

export function validatePropertyPatch(payload = {}) {
  const updates = {};

  if (payload.title !== undefined) {
    if (typeof payload.title !== 'string' || !payload.title.trim()) {
      throw apiError('Property title cannot be empty.');
    }
    updates.title = payload.title.trim().slice(0, 160);
  }
  if (payload.price !== undefined) {
    const price = Number(payload.price);
    if (!Number.isFinite(price) || price <= 0) {
      throw apiError('Enter a valid property price.');
    }
    updates.price = price;
  }
  if (payload.description !== undefined) {
    if (typeof payload.description !== 'string') throw apiError('Description must be text.');
    updates.description = payload.description.slice(0, 5000);
  }
  if (payload.address !== undefined) {
    if (typeof payload.address !== 'string') throw apiError('Address must be text.');
    updates.address = payload.address.trim().slice(0, 500);
  }
  if (payload.furnishing !== undefined && typeof payload.furnishing === 'string') {
    updates.furnishing = payload.furnishing.trim().slice(0, 40);
  }
  if (payload.availabilityStatus !== undefined) {
    if (!VALID_AVAILABILITY_STATUSES.has(payload.availabilityStatus)) {
      throw apiError('Choose a valid availability status.');
    }
    updates.availabilityStatus = payload.availabilityStatus;
  }
  if (payload.area !== undefined) {
    const area = optionalNumber(payload.area, { min: 0 });
    if (Number.isNaN(area)) throw apiError('Area must be a positive number.');
    updates.area = area;
  }
  if (payload.bedrooms !== undefined) {
    const bedrooms = optionalNumber(payload.bedrooms, { min: 0, max: 100 });
    if (Number.isNaN(bedrooms)) throw apiError('Bedrooms must be between 0 and 100.');
    updates.bedrooms = bedrooms;
  }
  if (payload.bathrooms !== undefined) {
    const bathrooms = optionalNumber(payload.bathrooms, { min: 0, max: 100 });
    if (Number.isNaN(bathrooms)) throw apiError('Bathrooms must be between 0 and 100.');
    updates.bathrooms = bathrooms;
  }
  if (payload.amenities !== undefined) {
    if (!Array.isArray(payload.amenities)) throw apiError('Amenities must be an array.');
    updates.amenities = payload.amenities.filter((a) => typeof a === 'string').slice(0, 40);
  }

  return updates;
}

export function validateInquiryPayload(payload = {}) {
  const { name = '', phone = '', email = '', message = '' } = payload;
  if (typeof name !== 'string' || name.trim().length < 2) {
    throw apiError('Please enter your full name.');
  }
  if (typeof phone !== 'string' || phone.replace(/\D/g, '').length < 7) {
    throw apiError('Please enter a valid contact phone number.');
  }
  if (typeof message !== 'string' || message.trim().length < 5 || message.length > 1000) {
    throw apiError('Enter a short message (5 to 1,000 characters).');
  }
  return {
    name: name.trim().slice(0, 120),
    phone: phone.trim().slice(0, 30),
    email: typeof email === 'string' ? email.trim().slice(0, 160) : '',
    message: message.trim(),
  };
}

export function validateVisitPayload(payload = {}) {
  const { name = '', phone = '', preferredDate = '', timeSlot = '', notes = '' } = payload;
  if (typeof name !== 'string' || name.trim().length < 2) {
    throw apiError('Please enter visitor name.');
  }
  if (typeof phone !== 'string' || phone.replace(/\D/g, '').length < 7) {
    throw apiError('Please enter a valid phone number for visit confirmation.');
  }
  if (typeof preferredDate !== 'string' || Number.isNaN(Date.parse(preferredDate))) {
    throw apiError('Select a valid preferred visit date.');
  }
  if (!VISIT_TIME_SLOTS.has(timeSlot)) {
    throw apiError('Select a valid time slot.');
  }
  return {
    name: name.trim().slice(0, 120),
    phone: phone.trim().slice(0, 30),
    preferredDate: preferredDate.slice(0, 10),
    timeSlot,
    notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : '',
  };
}

export function validateReportPayload(payload = {}) {
  const { reason, details = '' } = payload;
  if (!REPORT_REASONS.has(reason) || typeof details !== 'string' || details.length > 2000) {
    throw apiError('Choose a valid report reason and keep details under 2,000 characters.');
  }
  return { reason, details: details.trim() };
}
