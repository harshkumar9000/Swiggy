import { INITIAL_RESTAURANTS } from '../data/mockRestaurants';
import { buildInitialListings } from '../data/mockListings';
import {
  DEMO_USERS,
  buildInitialActivityLog,
  buildInitialReservations,
  buildInitialSafetyReports,
} from '../data/mockOrders';
import { getEffectiveListingStatus, getRemainingPortions } from '../utils/availability';

export const STORAGE_KEY = 'lastcall_campus_demo_v1';

let memoryFallback = null;

function hasLocalStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function createSeedState(baseNowMs = Date.now()) {
  return {
    version: 1,
    seededAt: new Date(baseNowMs).toISOString(),
    restaurants: structuredClone(INITIAL_RESTAURANTS),
    listings: buildInitialListings(baseNowMs),
    reservations: buildInitialReservations(baseNowMs),
    safetyReports: buildInitialSafetyReports(baseNowMs),
    activityLog: buildInitialActivityLog(baseNowMs),
    savedListingIds: ['listing_002', 'listing_004'],
    studentProfile: structuredClone(DEMO_USERS.student),
    activeRole: 'student',
    activePartnerRestaurantId: 'rest_001',
  };
}

/**
 * Keeps reservation/listing expiry consistent with wall-clock time without
 * fabricating or mutating already completed states.
 */
export function reconcileTemporalState(state, nowMs = Date.now()) {
  if (!state) return state;
  const listingsById = new Map();
  let mutated = false;

  const nextListings = state.listings.map((listing) => {
    const effective = getEffectiveListingStatus(listing, nowMs);
    let next = listing;
    if (effective === 'expired' && listing.status === 'active') {
      next = { ...listing, status: 'expired' };
      mutated = true;
    } else if (
      effective === 'sold_out' &&
      listing.status === 'active' &&
      getRemainingPortions(listing) === 0
    ) {
      next = { ...listing, status: 'sold_out' };
      mutated = true;
    }
    listingsById.set(next.id, next);
    return next;
  });

  const nextReservations = state.reservations.map((res) => {
    if (res.status !== 'reserved') return res;
    const listing = listingsById.get(res.listingId);
    if (!listing) return res;
    const pickupEndMs = Date.parse(listing.pickupEnd);
    if (!Number.isNaN(pickupEndMs) && nowMs >= pickupEndMs) {
      mutated = true;
      return { ...res, status: 'expired' };
    }
    return res;
  });

  if (!mutated) return state;
  return {
    ...state,
    listings: nextListings,
    reservations: nextReservations,
  };
}

export const storageService = {
  loadState(nowMs = Date.now()) {
    let parsed = null;
    if (hasLocalStorage()) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) parsed = JSON.parse(raw);
      } catch {
        parsed = null;
      }
    } else if (memoryFallback) {
      parsed = memoryFallback;
    }

    if (!parsed || !Array.isArray(parsed.listings) || !Array.isArray(parsed.restaurants)) {
      const fresh = createSeedState(nowMs);
      this.saveState(fresh);
      return fresh;
    }

    const reconciled = reconcileTemporalState(parsed, nowMs);
    if (reconciled !== parsed) {
      this.saveState(reconciled);
    }
    return reconciled;
  },

  saveState(state) {
    memoryFallback = state;
    if (hasLocalStorage()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors in constrained environments
      }
    }
    return state;
  },

  updateState(updater, nowMs = Date.now()) {
    const current = this.loadState(nowMs);
    const next = updater(structuredClone(current), nowMs);
    return this.saveState(next);
  },

  resetDemoData(nowMs = Date.now()) {
    const fresh = createSeedState(nowMs);
    return this.saveState(fresh);
  },
};
