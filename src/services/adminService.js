import { storageService } from './storageService';
import { getEffectiveListingStatus, getRemainingPortions } from '../utils/availability';
import { validateSafetyReport } from '../utils/validation';

export const adminService = {
  getDashboardMetrics(nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    const activeRestaurants = state.restaurants.filter((r) => r.status === 'approved').length;
    const totalRestaurants = state.restaurants.length;

    let activeListings = 0;
    let totalPortionsListed = 0;
    let availablePortions = 0;
    let reservedPortions = 0;
    let handedOverPortions = 0;

    state.listings.forEach((l) => {
      const eff = getEffectiveListingStatus(l, nowMs);
      if (eff === 'active') activeListings += 1;
      totalPortionsListed += Number(l.quantityAvailable) || 0;
      availablePortions += getRemainingPortions(l);
      reservedPortions += Number(l.quantityReserved) || 0;
      handedOverPortions += Number(l.quantityHandedOver) || 0;
    });

    const activeOrCompletedReservations = state.reservations.filter(
      (r) => r.status === 'reserved' || r.status === 'picked_up',
    );
    const completedReservations = state.reservations.filter((r) => r.status === 'picked_up');
    const estimatedRecoveredSales = completedReservations.reduce(
      (sum, r) => sum + (Number(r.totalPrice) || 0),
      0,
    );
    const committedPortions = reservedPortions + handedOverPortions;
    const sellThroughRate =
      totalPortionsListed > 0 ? Math.round((committedPortions / totalPortionsListed) * 100) : 0;

    const openReports = state.safetyReports.filter(
      (rep) => rep.status === 'open' || rep.status === 'under_review',
    ).length;

    // Build honest data-backed chart breakdown by restaurant
    const restaurantPortionsChart = state.restaurants.map((rest) => {
      const restListings = state.listings.filter((l) => l.restaurantId === rest.id);
      return {
        name: rest.name.replace(' Campus', '').split(' ').slice(0, 2).join(' '),
        fullName: rest.name,
        Available: restListings.reduce((s, l) => s + getRemainingPortions(l), 0),
        Reserved: restListings.reduce((s, l) => s + (l.quantityReserved || 0), 0),
        HandedOver: restListings.reduce((s, l) => s + (l.quantityHandedOver || 0), 0),
      };
    });

    return {
      activeRestaurants,
      totalRestaurants,
      activeListings,
      totalListings: state.listings.length,
      totalPortionsListed,
      availablePortions,
      reservedPortions,
      handedOverPortions,
      totalReservations: activeOrCompletedReservations.length,
      completedCount: completedReservations.length,
      sellThroughRate,
      estimatedRecoveredSales,
      openReports,
      restaurantPortionsChart,
    };
  },

  getRestaurants(nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    return state.restaurants.map((rest) => {
      const listings = state.listings.filter((l) => l.restaurantId === rest.id);
      const activeCount = listings.filter(
        (l) => getEffectiveListingStatus(l, nowMs) === 'active',
      ).length;
      return {
        ...rest,
        totalListings: listings.length,
        activeListings: activeCount,
      };
    });
  },

  updateRestaurantStatus(restaurantId, status, reason = '', nowMs = Date.now()) {
    storageService.updateState((draft) => {
      const idx = draft.restaurants.findIndex((r) => r.id === restaurantId);
      if (idx === -1) throw new Error('Restaurant not found.');
      const rest = draft.restaurants[idx];
      draft.restaurants[idx] = {
        ...rest,
        status,
        moderationReason: reason,
      };
      draft.activityLog.unshift({
        id: `act_${Date.now()}`,
        type: 'moderation',
        message: `Admin changed ${rest.name} status to ${status}${reason ? `: ${reason}` : ''}.`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);
  },

  getSafetyReports(nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    const listingMap = new Map(state.listings.map((l) => [l.id, l]));
    const restaurantMap = new Map(state.restaurants.map((r) => [r.id, r]));
    return state.safetyReports
      .map((rep) => {
        const listing = listingMap.get(rep.listingId) || null;
        const restaurant = restaurantMap.get(rep.restaurantId || listing?.restaurantId) || null;
        return {
          ...rep,
          listing,
          restaurant,
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  },

  createSafetyReport(payload, nowMs = Date.now()) {
    const validation = validateSafetyReport(payload);
    if (!validation.isValid) {
      const err = new Error('Please complete the concern details.');
      err.validationErrors = validation.errors;
      throw err;
    }

    let created = null;
    storageService.updateState((draft) => {
      const listing = draft.listings.find((l) => l.id === payload.listingId) || null;
      const restaurant = draft.restaurants.find(
        (r) => r.id === (payload.restaurantId || listing?.restaurantId),
      );
      created = {
        id: `report_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        listingId: payload.listingId,
        restaurantId: restaurant?.id || listing?.restaurantId || '',
        reporterId: payload.reporterId || draft.studentProfile?.id || 'student_001',
        reporterName: payload.reporterName || draft.studentProfile?.name || 'Demo Student',
        reason: payload.reason.trim(),
        description: payload.description.trim(),
        status: 'open',
        adminNote: '',
        createdAt: new Date(nowMs).toISOString(),
        reviewedAt: null,
      };
      draft.safetyReports.unshift(created);
      draft.activityLog.unshift({
        id: `act_${Date.now()}`,
        type: 'safety_report',
        message: `New safety concern reported for ${listing?.title || 'listing'}: ${created.reason}.`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);

    return created;
  },

  reviewSafetyReport(id, decision, nowMs = Date.now()) {
    storageService.updateState((draft) => {
      const idx = draft.safetyReports.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error('Safety report not found.');
      const rep = draft.safetyReports[idx];
      const nextStatus = decision.status || 'resolved';
      const note = decision.adminNote || '';

      draft.safetyReports[idx] = {
        ...rep,
        status: nextStatus,
        adminNote: note,
        reviewedAt: new Date(nowMs).toISOString(),
      };

      if (decision.suspendListing && rep.listingId) {
        const lIdx = draft.listings.findIndex((l) => l.id === rep.listingId);
        if (lIdx >= 0) {
          draft.listings[lIdx] = {
            ...draft.listings[lIdx],
            status: 'suspended',
            statusReason: note || `Suspended following safety report (${rep.reason})`,
          };
        }
      }

      draft.activityLog.unshift({
        id: `act_${Date.now()}`,
        type: 'moderation',
        message: `Admin marked safety report #${rep.id} as ${nextStatus}${decision.suspendListing ? ' and suspended the listing' : ''}.`,
        createdAt: new Date(nowMs).toISOString(),
      });
      return draft;
    }, nowMs);
  },

  getActivityLog(nowMs = Date.now()) {
    const state = storageService.loadState(nowMs);
    return state.activityLog.slice(0, 20);
  },
};
