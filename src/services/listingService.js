import { storageService } from './storageService';
import {
  getEffectiveListingStatus,
  getRemainingPortions,
  getReservedAndHandedOverCount,
} from '../utils/availability';
import { calculateDiscountPercent } from '../utils/currency';
import { getRemainingMs } from '../utils/time';
import { validateListingPayload } from '../utils/validation';

function enrichListing(listing, restaurantMap, nowMs = Date.now()) {
  const restaurant = restaurantMap.get(listing.restaurantId) || null;
  const effectiveStatus = getEffectiveListingStatus(listing, nowMs);
  const remainingPortions = getRemainingPortions(listing);
  const discountPercent = calculateDiscountPercent(listing.originalPrice, listing.lastCallPrice);
  return {
    ...listing,
    restaurant,
    effectiveStatus,
    remainingPortions,
    discountPercent,
    remainingMs: getRemainingMs(listing.pickupEnd, nowMs),
  };
}

export const listingService = {
  getAllListings(filters = {}, nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    const restaurantMap = new Map(state.restaurants.map((r) => [r.id, r]));

    let items = state.listings.map((l) => enrichListing(l, restaurantMap, nowMs));

    if (filters.restaurantId) {
      items = items.filter((item) => item.restaurantId === filters.restaurantId);
    }

    if (filters.onlyApprovedRestaurants) {
      items = items.filter((item) => item.restaurant?.status === 'approved');
    }

    if (filters.excludeHidden) {
      items = items.filter(
        (item) =>
          item.effectiveStatus !== 'cancelled' &&
          item.effectiveStatus !== 'suspended' &&
          item.effectiveStatus !== 'draft',
      );
    }

    if (filters.onlyAvailable) {
      items = items.filter((item) => item.effectiveStatus === 'active' && item.remainingPortions > 0);
    }

    if (filters.campusArea && filters.campusArea !== 'Demo Campus (All)') {
      items = items.filter((item) => item.restaurant?.campusArea === filters.campusArea);
    }

    if (filters.category && filters.category !== 'All') {
      if (filters.category === 'Veg') {
        items = items.filter((item) => item.dietaryType === 'veg');
      } else if (filters.category === 'Non-veg') {
        items = items.filter((item) => item.dietaryType === 'non-veg');
      } else {
        items = items.filter((item) => item.category === filters.category);
      }
    }

    if (filters.maxPrice && Number(filters.maxPrice) > 0) {
      const maxP = Number(filters.maxPrice);
      items = items.filter((item) => item.lastCallPrice <= maxP);
    }

    if (filters.maxDistanceKm && Number(filters.maxDistanceKm) > 0) {
      const maxDist = Number(filters.maxDistanceKm);
      items = items.filter((item) => (item.restaurant?.distanceKm ?? 99) <= maxDist);
    }

    if (filters.maxMinutesToEnd && Number(filters.maxMinutesToEnd) > 0) {
      const maxMs = Number(filters.maxMinutesToEnd) * 60 * 1000;
      items = items.filter((item) => item.remainingMs > 0 && item.remainingMs <= maxMs);
    }

    if (filters.savedIds) {
      const savedSet = new Set(filters.savedIds);
      items = items.filter((item) => savedSet.has(item.id));
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.cuisine.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.restaurant?.name || '').toLowerCase().includes(q) ||
          (item.restaurant?.campusArea || '').toLowerCase().includes(q),
      );
    }

    const sortBy = filters.sortBy || 'pickup_deadline';
    items.sort((a, b) => {
      // Push sold_out/expired/paused below active ones on discovery sorting
      const aActive = a.effectiveStatus === 'active' ? 0 : 1;
      const bActive = b.effectiveStatus === 'active' ? 0 : 1;
      if (!filters.preserveStatusMix && aActive !== bActive) {
        return aActive - bActive;
      }

      if (sortBy === 'price_asc') {
        return a.lastCallPrice - b.lastCallPrice;
      }
      if (sortBy === 'distance_asc') {
        return (a.restaurant?.distanceKm ?? 99) - (b.restaurant?.distanceKm ?? 99);
      }
      if (sortBy === 'newest') {
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      if (sortBy === 'discount_desc') {
        return (b.discountPercent || 0) - (a.discountPercent || 0);
      }
      // default: pickup_deadline (soonest first)
      return Date.parse(a.pickupEnd) - Date.parse(b.pickupEnd);
    });

    return items;
  },

  getActiveListings(filters = {}, nowMs = Date.now()) {
    return this.getAllListings(
      {
        ...filters,
        onlyApprovedRestaurants: true,
        excludeHidden: true,
      },
      nowMs,
    );
  },

  getListingById(id, nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    const restaurantMap = new Map(state.restaurants.map((r) => [r.id, r]));
    const listing = state.listings.find((l) => l.id === id);
    if (!listing) return null;
    return enrichListing(listing, restaurantMap, nowMs);
  },

  createListing(payload, nowMs = Date.now()) {
    const validation = validateListingPayload(payload, { nowMs, isEdit: false });
    if (!validation.isValid) {
      const error = new Error('Please fix validation errors before publishing.');
      error.validationErrors = validation.errors;
      throw error;
    }

    let createdListing = null;
    storageService.updateState((draft) => {
      const restaurant = draft.restaurants.find((r) => r.id === payload.restaurantId);
      if (!restaurant) {
        throw new Error('Selected restaurant partner was not found.');
      }
      if (restaurant.status !== 'approved') {
        throw new Error('Suspended partners cannot publish new listings.');
      }

      const id = `listing_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      createdListing = {
        id,
        restaurantId: payload.restaurantId,
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        cuisine: payload.cuisine.trim(),
        dietaryType: payload.dietaryType,
        allergens: Array.isArray(payload.allergens) ? payload.allergens : [],
        imageUrl: payload.imageUrl,
        originalPrice: Math.round(Number(payload.originalPrice)),
        lastCallPrice: Math.round(Number(payload.lastCallPrice)),
        quantityAvailable: Number(payload.quantityAvailable),
        quantityReserved: 0,
        quantityHandedOver: 0,
        preparedAt: new Date(payload.preparedAt).toISOString(),
        packedAt: new Date(payload.packedAt).toISOString(),
        pickupStart: new Date(payload.pickupStart).toISOString(),
        pickupEnd: new Date(payload.pickupEnd).toISOString(),
        consumeBy: new Date(payload.consumeBy).toISOString(),
        handlingInstructions: payload.handlingInstructions.trim(),
        pickupInstructions: payload.pickupInstructions.trim(),
        safetyConfirmed: true,
        status: 'active',
        createdAt: new Date(nowMs).toISOString(),
      };

      draft.listings.unshift(createdListing);
      draft.activityLog.unshift({
        id: `act_${Date.now()}`,
        type: 'listing',
        message: `${restaurant.name} published ${createdListing.title} (${createdListing.quantityAvailable} portions).`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);

    return this.getListingById(createdListing.id, nowMs);
  },

  updateListing(id, payload, nowMs = Date.now()) {
    let updatedId = id;
    storageService.updateState((draft) => {
      const idx = draft.listings.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error('Listing not found.');
      const existing = draft.listings[idx];
      const lockedPortions = getReservedAndHandedOverCount(existing);
      const hasReservations = lockedPortions > 0;

      // If reservations already exist, prevent changing prices or food-safety details
      const merged = hasReservations
        ? {
            ...existing,
            quantityAvailable: Number(payload.quantityAvailable ?? existing.quantityAvailable),
            pickupInstructions: payload.pickupInstructions ?? existing.pickupInstructions,
          }
        : {
            ...existing,
            ...payload,
            originalPrice: Math.round(Number(payload.originalPrice ?? existing.originalPrice)),
            lastCallPrice: Math.round(Number(payload.lastCallPrice ?? existing.lastCallPrice)),
            quantityAvailable: Number(payload.quantityAvailable ?? existing.quantityAvailable),
          };

      const validation = validateListingPayload(merged, {
        nowMs,
        isEdit: true,
        existingReservedTotal: lockedPortions,
      });
      if (!validation.isValid) {
        const error = new Error('Please fix validation errors before saving.');
        error.validationErrors = validation.errors;
        throw error;
      }

      const remainingAfter = Math.max(0, merged.quantityAvailable - lockedPortions);
      let nextStatus = merged.status;
      if (remainingAfter === 0 && nextStatus === 'active') {
        nextStatus = 'sold_out';
      } else if (
        remainingAfter > 0 &&
        nextStatus === 'sold_out' &&
        Date.parse(merged.pickupEnd) > nowMs
      ) {
        nextStatus = 'active';
      }

      draft.listings[idx] = {
        ...merged,
        status: nextStatus,
      };
      return draft;
    }, nowMs);

    return this.getListingById(updatedId, nowMs);
  },

  updateListingStatus(id, status, reason = '', nowMs = Date.now()) {
    storageService.updateState((draft) => {
      const idx = draft.listings.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error('Listing not found.');
      const existing = draft.listings[idx];
      const restaurant = draft.restaurants.find((r) => r.id === existing.restaurantId);

      let nextStatus = status;
      if (status === 'sold_out') {
        // Set quantityAvailable down to locked portions if marking sold out
        const locked = getReservedAndHandedOverCount(existing);
        draft.listings[idx] = {
          ...existing,
          quantityAvailable: locked,
          status: 'sold_out',
          statusReason: reason || 'Marked sold out by partner',
        };
      } else {
        if (status === 'active' && getRemainingPortions(existing) === 0) {
          nextStatus = 'sold_out';
        }
        draft.listings[idx] = {
          ...existing,
          status: nextStatus,
          statusReason: reason || existing.statusReason || '',
        };
      }

      draft.activityLog.unshift({
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'status',
        message: `${restaurant?.name || 'Partner'} marked "${existing.title}" as ${nextStatus}${reason ? ` (${reason})` : ''}.`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);

    return this.getListingById(id, nowMs);
  },
};
