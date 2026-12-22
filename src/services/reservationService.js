import { storageService } from './storageService';
import {
  canCancelReservation,
  getRemainingPortions,
  isListingReservable,
} from '../utils/availability';

function generateUniquePickupCode(existingReservations) {
  const used = new Set(existingReservations.map((r) => r.pickupCode));
  for (let i = 0; i < 25; i += 1) {
    const code = `LC-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!used.has(code)) return code;
  }
  return `LC-${String(Date.now()).slice(-4)}`;
}

function hydrateReservations(reservations, state) {
  const listingMap = new Map(state.listings.map((l) => [l.id, l]));
  const restaurantMap = new Map(state.restaurants.map((r) => [r.id, r]));
  return reservations
    .map((res) => {
      const listing = listingMap.get(res.listingId) || null;
      const restaurant = restaurantMap.get(res.restaurantId || listing?.restaurantId) || null;
      return {
        ...res,
        listing,
        restaurant,
      };
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export const reservationService = {
  createReservation({ listingId, quantity, studentId, studentName }, nowMs = Date.now()) {
    const qty = Number(quantity);
    let created = null;

    storageService.updateState((draft) => {
      const idx = draft.listings.findIndex((l) => l.id === listingId);
      if (idx === -1) {
        throw new Error('Listing could not be found.');
      }
      const listing = draft.listings[idx];
      const restaurant = draft.restaurants.find((r) => r.id === listing.restaurantId) || null;

      const check = isListingReservable(listing, qty, nowMs, restaurant);
      if (!check.ok) {
        throw new Error(check.reason);
      }

      const nextReserved = (listing.quantityReserved || 0) + qty;
      const nextRemaining = Math.max(
        0,
        listing.quantityAvailable - nextReserved - (listing.quantityHandedOver || 0),
      );
      const nextStatus = nextRemaining === 0 ? 'sold_out' : 'active';

      draft.listings[idx] = {
        ...listing,
        quantityReserved: nextReserved,
        status: nextStatus,
      };

      const pickupCode = generateUniquePickupCode(draft.reservations);
      created = {
        id: `order_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        pickupCode,
        studentId: studentId || draft.studentProfile?.id || 'student_001',
        studentName: studentName || draft.studentProfile?.name || 'Demo Student',
        listingId: listing.id,
        restaurantId: listing.restaurantId,
        quantity: qty,
        unitPrice: listing.lastCallPrice,
        totalPrice: listing.lastCallPrice * qty,
        status: 'reserved',
        createdAt: new Date(nowMs).toISOString(),
        pickedUpAt: null,
      };

      draft.reservations.unshift(created);
      draft.activityLog.unshift({
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'reservation',
        message: `${created.studentName} reserved ${qty}x ${listing.title} from ${restaurant?.name || 'partner'} (${pickupCode}).`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);

    const state = storageService.loadState(nowMs);
    return hydrateReservations([created], state)[0];
  },

  getReservationsForStudent(studentId, nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    const filtered = state.reservations.filter((r) => r.studentId === studentId);
    return hydrateReservations(filtered, state);
  },

  getReservationsForRestaurant(restaurantId, nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    const filtered = state.reservations.filter((r) => r.restaurantId === restaurantId);
    return hydrateReservations(filtered, state);
  },

  getAllReservations(nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    return hydrateReservations(state.reservations, state);
  },

  cancelReservation(id, reason = 'Cancelled by student before cutoff', nowMs = Date.now()) {
    let updated = null;
    storageService.updateState((draft) => {
      const rIdx = draft.reservations.findIndex((r) => r.id === id);
      if (rIdx === -1) throw new Error('Reservation not found.');
      const res = draft.reservations[rIdx];
      const lIdx = draft.listings.findIndex((l) => l.id === res.listingId);
      const listing = lIdx >= 0 ? draft.listings[lIdx] : null;

      const policy = canCancelReservation(res, listing, nowMs);
      if (!policy.allowed) {
        throw new Error(policy.reason);
      }

      updated = {
        ...res,
        status: 'cancelled',
        cancelReason: reason,
      };
      draft.reservations[rIdx] = updated;

      if (listing) {
        const nextReserved = Math.max(0, (listing.quantityReserved || 0) - res.quantity);
        const nextListing = {
          ...listing,
          quantityReserved: nextReserved,
        };
        const remaining = getRemainingPortions(nextListing);
        if (
          listing.status === 'sold_out' &&
          remaining > 0 &&
          Date.parse(listing.pickupEnd) > nowMs
        ) {
          nextListing.status = 'active';
        }
        draft.listings[lIdx] = nextListing;
      }

      draft.activityLog.unshift({
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'cancellation',
        message: `Reservation ${res.pickupCode} (${res.quantity}x ${listing?.title || 'item'}) was cancelled.`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);

    const state = storageService.loadState(nowMs);
    return hydrateReservations([updated], state)[0];
  },

  confirmPickup(id, pickupCode, nowMs = Date.now()) {
    let updated = null;
    storageService.updateState((draft) => {
      const rIdx = draft.reservations.findIndex((r) => r.id === id);
      if (rIdx === -1) throw new Error('Reservation not found.');
      const res = draft.reservations[rIdx];
      if (res.status !== 'reserved') {
        throw new Error(`Reservation cannot be handed over (status: ${res.status}).`);
      }

      const normalizedInput = String(pickupCode || '').trim().toUpperCase();
      const expected = String(res.pickupCode || '').trim().toUpperCase();
      if (!normalizedInput || (normalizedInput !== expected && `LC-${normalizedInput}` !== expected)) {
        throw new Error(`Pickup code does not match. Expected ${expected}.`);
      }

      updated = {
        ...res,
        status: 'picked_up',
        pickedUpAt: new Date(nowMs).toISOString(),
      };
      draft.reservations[rIdx] = updated;

      const lIdx = draft.listings.findIndex((l) => l.id === res.listingId);
      if (lIdx >= 0) {
        const listing = draft.listings[lIdx];
        const nextReserved = Math.max(0, (listing.quantityReserved || 0) - res.quantity);
        const nextHandedOver = (listing.quantityHandedOver || 0) + res.quantity;
        draft.listings[lIdx] = {
          ...listing,
          quantityReserved: nextReserved,
          quantityHandedOver: nextHandedOver,
        };
      }

      const restaurant = draft.restaurants.find((r) => r.id === res.restaurantId);
      draft.activityLog.unshift({
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'handover',
        message: `${restaurant?.name || 'Partner'} verified pickup code ${res.pickupCode} and marked order handed over.`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);

    const state = storageService.loadState(nowMs);
    return hydrateReservations([updated], state)[0];
  },
};
