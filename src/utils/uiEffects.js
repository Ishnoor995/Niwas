/**
 * Shared visual utilities matching Niwas architectural UI cards and image fallbacks.
 */

export const LISTING_THUMB_FALLBACK =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 80 80%22%3E%3Crect width=%2280%22 height=%2280%22 fill=%22%23121715%22/%3E%3Cpath d=%22M20 56V32l20-12 20 12v24H20z%22 fill=%22none%22 stroke=%22%235C6660%22 stroke-width=%222.5%22/%3E%3C/svg%3E';

export function handleListingImageError(e) {
  e.currentTarget.onerror = null;
  e.currentTarget.src = LISTING_THUMB_FALLBACK;
}

export function updateSpotlight(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
}
