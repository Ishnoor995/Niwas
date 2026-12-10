import { Property } from '../models.js';

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  if (
    ![lat1, lng1, lat2, lng2].every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function findDuplicatePhotoHashes(hashes = [], excludeListingId = null) {
  const cleanHashes = Array.from(new Set(hashes.filter((h) => typeof h === 'string' && h.length >= 16)));
  if (cleanHashes.length === 0) return [];

  const allProps = await Property.find({ status: { $ne: 'Removed' } })
    .select('_id title ownerUserId photos')
    .lean();

  const matches = [];
  for (const prop of allProps) {
    if (excludeListingId && (prop._id === excludeListingId || prop.id === excludeListingId)) continue;
    const propHashes = (prop.photos || []).map((p) => p?.hash).filter(Boolean);
    for (const hash of cleanHashes) {
      if (propHashes.includes(hash)) {
        matches.push({
          hash,
          matchedListingId: prop._id,
          matchedListingTitle: prop.title,
          matchedOwnerId: prop.ownerUserId,
        });
      }
    }
  }
  return matches;
}

function normalizeText(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export async function evaluateListingFraudSignals({
  listingData,
  user,
  allPropertiesCache = null,
}) {
  const flags = [];
  const existing =
    allPropertiesCache ||
    (await Property.find({ status: { $ne: 'Removed' } })
      .select('_id title city locality address price area listingType latitude longitude ownerUserId photos')
      .lean());

  const userId = user?._id?.toString();

  // 1. Duplicate photo hashes across existing listings
  const incomingHashes = (listingData.photos || [])
    .map((p) => (typeof p === 'object' ? p.hash : null))
    .filter(Boolean);

  if (incomingHashes.length > 0) {
    const hashMatches = [];
    for (const prop of existing) {
      if (listingData._id && prop._id === listingData._id) continue;
      const existingHashes = (prop.photos || []).map((p) => p?.hash).filter(Boolean);
      if (incomingHashes.some((h) => existingHashes.includes(h))) {
        hashMatches.push(prop.title);
      }
    }
    if (hashMatches.length > 0) {
      flags.push({
        code: 'DUPLICATE_PHOTO_HASH',
        severity: 'high',
        message: `Photo hash matches existing listing(s): ${hashMatches.slice(0, 2).join(', ')}.`,
        detectedAt: new Date().toISOString(),
      });
    }
  }

  // 2. Same property listed from different accounts (within 65m OR identical locality + address)
  const targetAddr = normalizeText(listingData.address);
  const targetLoc = normalizeText(listingData.locality);
  const targetCity = normalizeText(listingData.city);

  const crossAccountMatches = existing.filter((prop) => {
    if (listingData._id && prop._id === listingData._id) return false;
    if (!prop.ownerUserId || prop.ownerUserId === userId) return false;

    const dist = haversineDistanceMeters(
      Number(listingData.latitude),
      Number(listingData.longitude),
      Number(prop.latitude),
      Number(prop.longitude)
    );
    if (dist !== null && dist <= 65) return true;

    return (
      targetAddr.length >= 8 &&
      normalizeText(prop.city) === targetCity &&
      normalizeText(prop.locality) === targetLoc &&
      normalizeText(prop.address) === targetAddr
    );
  });

  if (crossAccountMatches.length > 0) {
    flags.push({
      code: 'CROSS_ACCOUNT_DUPLICATE_PROPERTY',
      severity: 'high',
      message: `Location/address matches "${crossAccountMatches[0].title}" under another account.`,
      detectedAt: new Date().toISOString(),
    });
  }

  // 3. Many listings from a new account (account < 7 days old with >= 2 prior listings)
  const accountCreatedAt = user?.createdAt ? Date.parse(user.createdAt) : NaN;
  const isNewAccount =
    Number.isFinite(accountCreatedAt) && Date.now() - accountCreatedAt < 7 * 24 * 60 * 60 * 1000;
  const userListingCount = existing.filter((p) => p.ownerUserId === userId).length;
  if (isNewAccount && userListingCount >= 2 && user?.role !== 'admin') {
    flags.push({
      code: 'NEW_ACCOUNT_HIGH_VOLUME',
      severity: 'medium',
      message: `New account (${userListingCount + 1} listings within 7 days of signup).`,
      detectedAt: new Date().toISOString(),
    });
  }

  // 4. Price far below area average (< 45% of same city + listingType mean price/sqft)
  if (Number(listingData.price) > 0 && Number(listingData.area) > 0) {
    const comparable = existing.filter(
      (p) =>
        normalizeText(p.city) === targetCity &&
        p.listingType === listingData.listingType &&
        Number(p.price) > 0 &&
        Number(p.area) > 0
    );
    if (comparable.length >= 1) {
      const avgPpsqft =
        comparable.reduce((sum, p) => sum + Number(p.price) / Number(p.area), 0) /
        comparable.length;
      const incomingPpsqft = Number(listingData.price) / Number(listingData.area);
      if (avgPpsqft > 0 && incomingPpsqft < avgPpsqft * 0.45) {
        flags.push({
          code: 'PRICE_BELOW_AREA_AVERAGE',
          severity: 'medium',
          message: `Price ₹${Math.round(incomingPpsqft).toLocaleString('en-IN')}/sq ft is over 55% below ${listingData.city} average (₹${Math.round(avgPpsqft).toLocaleString('en-IN')}/sq ft).`,
          detectedAt: new Date().toISOString(),
        });
      }
    }
  }

  return flags;
}
