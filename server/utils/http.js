export function apiError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function optionalNumber(value, { min, max } = {}) {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num)) return undefined;
  if (min !== undefined && num < min) return NaN;
  if (max !== undefined && num > max) return NaN;
  return num;
}

export const BADGE_EXPIRY_DAYS = 180;
const BADGE_EXPIRY_MS = BADGE_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

export function formatShortDate(dateValue) {
  if (!dateValue) return '';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function deriveBadgeMetadata(property) {
  const lastVerifiedRaw = property.papers_sighted_at || property.lastVerifiedAt;
  const lastVerifiedMs = lastVerifiedRaw ? Date.parse(lastVerifiedRaw) : NaN;
  const badgeExpired =
    Number.isFinite(lastVerifiedMs) && Date.now() - lastVerifiedMs > BADGE_EXPIRY_MS;

  const badgeExpiresAt = Number.isFinite(lastVerifiedMs)
    ? new Date(lastVerifiedMs + BADGE_EXPIRY_MS).toISOString()
    : property.badge_expires_at || null;

  const verificationLevel = Number(property.verification_level || 0);
  const papersSighted = Boolean(
    property.papers_sighted ||
      verificationLevel === 3 ||
      (property.verification?.documentsReviewed?.checked || 0) > 0
  );

  let lifecycleStatus = 'Pending verification';
  if (property.status === 'draft') lifecycleStatus = 'Draft';
  else if (property.status === 'rejected' || property.status === 'archived') {
    lifecycleStatus = 'Removed';
  } else if (badgeExpired) {
    lifecycleStatus = 'Expired';
  } else if (property.status === 'published') {
    if (verificationLevel >= 3 || papersSighted) lifecycleStatus = 'Verified (Level 3)';
    else if (verificationLevel === 2) lifecycleStatus = 'Live (Level 2)';
    else if (verificationLevel === 1) lifecycleStatus = 'Live (Level 1)';
    else lifecycleStatus = 'Live (Level 1)';
  }

  return {
    verification_level: verificationLevel,
    papers_sighted: papersSighted,
    papers_sighted_at: property.papers_sighted_at || (papersSighted ? lastVerifiedRaw || null : null),
    badge_expires_at: badgeExpiresAt,
    badge_expired: badgeExpired,
    lifecycle_status: lifecycleStatus,
    papers_sighted_label:
      papersSighted && lastVerifiedRaw
        ? `Documents sighted and matched to owner on ${formatShortDate(lastVerifiedRaw)}`
        : null,
  };
}

export function withPropertyId(property) {
  if (!property) return property;
  return {
    ...property,
    id: property.id || property._id,
    ...deriveBadgeMetadata(property),
  };
}

export function toPublicProperty(property) {
  const result = withPropertyId(property);
  const owner = { ...(result.owner || {}) };
  delete owner.email;
  if (owner.phone) {
    owner.phone = `${owner.phone.slice(0, 4)}••••${owner.phone.slice(-2)}`;
  }
  result.owner = owner;
  delete result.ownerUserId;
  delete result.reports;
  if (result.verification?.documentsReviewed?.items) {
    result.verification.documentsReviewed.items = result.verification.documentsReviewed.items.map(
      (document) => ({
        name: document.name,
        status: document.status,
        date: document.date,
      })
    );
  }
  return result;
}
