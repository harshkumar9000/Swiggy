import { getRemainingMs, isEndingSoon } from './time';

export const CANCELLATION_CUTOFF_MINUTES = 15;

export function getReservedAndHandedOverCount(listing) {
  if (!listing) return 0;
  return Math.max(0, (listing.quantityReserved || 0) + (listing.quantityHandedOver || 0));
}

export function getRemainingPortions(listing) {
  if (!listing) return 0;
  const total = Number(listing.quantityAvailable) || 0;
  const reserved = Number(listing.quantityReserved) || 0;
  const handedOver = Number(listing.quantityHandedOver) || 0;
  return Math.max(0, total - reserved - handedOver);
}

/**
 * Derives the live operational status of a listing against current wall-clock time
 * and remaining portions, respecting administrative or partner holds.
 */
export function getEffectiveListingStatus(listing, nowMs = Date.now()) {
  if (!listing) return 'expired';
  const raw = listing.status;
  if (raw === 'paused' || raw === 'cancelled' || raw === 'suspended' || raw === 'draft') {
    return raw;
  }
  if (getRemainingMs(listing.pickupEnd, nowMs) <= 0) {
    return 'expired';
  }
  if (raw === 'sold_out' || getRemainingPortions(listing) <= 0) {
    return 'sold_out';
  }
  return 'active';
}

export function isListingReservable(listing, requestedQty = 1, nowMs = Date.now(), restaurant = null) {
  if (!listing) return { ok: false, reason: 'Listing not found.' };
  if (restaurant && restaurant.status !== 'approved') {
    return { ok: false, reason: 'This restaurant partner is currently suspended.' };
  }
  const effectiveStatus = getEffectiveListingStatus(listing, nowMs);
  if (effectiveStatus === 'expired') {
    return { ok: false, reason: 'Pickup window for this listing has ended.' };
  }
  if (effectiveStatus === 'sold_out') {
    return { ok: false, reason: 'All portions have been reserved.' };
  }
  if (effectiveStatus !== 'active') {
    return { ok: false, reason: `Listing is currently ${effectiveStatus}.` };
  }
  const qty = Number(requestedQty);
  if (!Number.isInteger(qty) || qty < 1) {
    return { ok: false, reason: 'Select at least 1 portion.' };
  }
  const remaining = getRemainingPortions(listing);
  if (qty > remaining) {
    return {
      ok: false,
      reason:
        remaining === 0
          ? 'No portions remain.'
          : `Only ${remaining} portion${remaining === 1 ? '' : 's'} remaining.`,
    };
  }
  return { ok: true, remaining };
}

export function canCancelReservation(reservation, listing, nowMs = Date.now()) {
  if (!reservation || reservation.status !== 'reserved') {
    return { allowed: false, reason: 'Only active upcoming reservations can be cancelled.' };
  }
  if (!listing) {
    return { allowed: false, reason: 'Associated listing not found.' };
  }
  const remainingMs = getRemainingMs(listing.pickupEnd, nowMs);
  if (remainingMs <= 0) {
    return { allowed: false, reason: 'Pickup window has already closed.' };
  }
  if (remainingMs < CANCELLATION_CUTOFF_MINUTES * 60 * 1000) {
    return {
      allowed: false,
      reason: `Free cancellation closes ${CANCELLATION_CUTOFF_MINUTES} minutes before pickup ends.`,
    };
  }
  return { allowed: true, reason: 'Free ₹0 cancellation available.' };
}

export function getListingStatusTag(listing, nowMs = Date.now()) {
  const status = getEffectiveListingStatus(listing, nowMs);
  const remaining = getRemainingPortions(listing);

  if (status === 'suspended') {
    return { key: 'suspended', label: 'Suspended by Admin', tone: 'danger' };
  }
  if (status === 'cancelled') {
    return { key: 'cancelled', label: 'Cancelled', tone: 'muted' };
  }
  if (status === 'paused') {
    return { key: 'paused', label: 'Paused', tone: 'warning' };
  }
  if (status === 'expired') {
    return { key: 'expired', label: 'Expired', tone: 'muted' };
  }
  if (status === 'sold_out' || remaining === 0) {
    return { key: 'sold_out', label: 'Sold out', tone: 'muted' };
  }
  if (remaining <= 3) {
    return { key: 'few_left', label: `Few left · ${remaining}`, tone: 'danger' };
  }
  if (isEndingSoon(listing.pickupEnd, nowMs, 45)) {
    return { key: 'ending_soon', label: 'Ending soon', tone: 'warning' };
  }
  return { key: 'active', label: `${remaining} left`, tone: 'success' };
}
