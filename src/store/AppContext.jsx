import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storageService } from '../services/storageService';
import { listingService } from '../services/listingService';
import { reservationService } from '../services/reservationService';
import { adminService } from '../services/adminService';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [dataVersion, setDataVersion] = useState(0);
  const [appState, setAppState] = useState(() => storageService.loadState());
  const [toasts, setToasts] = useState([]);

  const refreshData = useCallback(() => {
    const latest = storageService.loadState();
    setAppState(latest);
    setDataVersion((v) => v + 1);
    return latest;
  }, []);

  // Reconcile expired windows periodically and sync across tabs
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const latest = storageService.loadState();
      setAppState(latest);
    }, 15000);

    const handleStorage = () => {
      refreshData();
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshData]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = '', tone = 'success', durationMs = 4200 }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      if (durationMs > 0) {
        window.setTimeout(() => {
          dismissToast(id);
        }, durationMs);
      }
      return id;
    },
    [dismissToast],
  );

  const setActiveRole = useCallback(
    (role) => {
      storageService.updateState((draft) => ({
        ...draft,
        activeRole: role,
      }));
      refreshData();
    },
    [refreshData],
  );

  const setActivePartnerRestaurantId = useCallback(
    (restaurantId) => {
      storageService.updateState((draft) => ({
        ...draft,
        activePartnerRestaurantId: restaurantId,
      }));
      refreshData();
    },
    [refreshData],
  );

  const setSelectedCampusArea = useCallback(
    (campusArea) => {
      storageService.updateState((draft) => ({
        ...draft,
        studentProfile: {
          ...draft.studentProfile,
          campusArea,
        },
      }));
      refreshData();
    },
    [refreshData],
  );

  const updateStudentProfile = useCallback(
    (updates) => {
      storageService.updateState((draft) => ({
        ...draft,
        studentProfile: {
          ...draft.studentProfile,
          ...updates,
        },
      }));
      refreshData();
      showToast({
        title: 'Preferences updated',
        description: 'Saved to local demo profile.',
        tone: 'success',
      });
    },
    [refreshData, showToast],
  );

  const toggleSavedListing = useCallback(
    (listingId) => {
      let added = false;
      storageService.updateState((draft) => {
        const current = new Set(draft.savedListingIds || []);
        if (current.has(listingId)) {
          current.delete(listingId);
          added = false;
        } else {
          current.add(listingId);
          added = true;
        }
        return {
          ...draft,
          savedListingIds: Array.from(current),
        };
      });
      refreshData();
      showToast({
        title: added ? 'Saved to favourites' : 'Removed from saved',
        tone: added ? 'success' : 'info',
        durationMs: 2200,
      });
      return added;
    },
    [refreshData, showToast],
  );

  const resetDemoData = useCallback(() => {
    storageService.resetDemoData();
    refreshData();
    showToast({
      title: 'Demo data reset',
      description: 'Restored fresh campus listings, reservations, and reports.',
      tone: 'info',
    });
  }, [refreshData, showToast]);

  const actions = useMemo(
    () => ({
      createReservation: (payload) => {
        const res = reservationService.createReservation(payload);
        refreshData();
        return res;
      },
      cancelReservation: (id, reason) => {
        const res = reservationService.cancelReservation(id, reason);
        refreshData();
        return res;
      },
      confirmPickup: (id, pickupCode) => {
        const res = reservationService.confirmPickup(id, pickupCode);
        refreshData();
        return res;
      },
      createListing: (payload) => {
        const listing = listingService.createListing(payload);
        refreshData();
        return listing;
      },
      updateListing: (id, payload) => {
        const listing = listingService.updateListing(id, payload);
        refreshData();
        return listing;
      },
      updateListingStatus: (id, status, reason) => {
        const listing = listingService.updateListingStatus(id, status, reason);
        refreshData();
        return listing;
      },
      updateRestaurantStatus: (id, status, reason) => {
        adminService.updateRestaurantStatus(id, status, reason);
        refreshData();
      },
      createSafetyReport: (payload) => {
        const rep = adminService.createSafetyReport(payload);
        refreshData();
        return rep;
      },
      reviewSafetyReport: (id, decision) => {
        adminService.reviewSafetyReport(id, decision);
        refreshData();
      },
    }),
    [refreshData],
  );

  const value = useMemo(
    () => ({
      dataVersion,
      role: appState.activeRole || 'student',
      activePartnerRestaurantId: appState.activePartnerRestaurantId || 'rest_001',
      studentProfile: appState.studentProfile,
      savedListingIds: appState.savedListingIds || [],
      restaurants: appState.restaurants || [],
      toasts,
      showToast,
      dismissToast,
      refreshData,
      setActiveRole,
      setActivePartnerRestaurantId,
      setSelectedCampusArea,
      updateStudentProfile,
      toggleSavedListing,
      resetDemoData,
      ...actions,
    }),
    [
      dataVersion,
      appState,
      toasts,
      showToast,
      dismissToast,
      refreshData,
      setActiveRole,
      setActivePartnerRestaurantId,
      setSelectedCampusArea,
      updateStudentProfile,
      toggleSavedListing,
      resetDemoData,
      actions,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return ctx;
}
