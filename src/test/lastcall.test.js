import { beforeEach, describe, expect, it } from 'vitest';
import { calculateDiscountPercent, formatINR } from '../utils/currency';
import {
  canCancelReservation,
  getEffectiveListingStatus,
  getRemainingPortions,
} from '../utils/availability';
import { validateListingPayload } from '../utils/validation';
import { storageService } from '../services/storageService';
import { listingService } from '../services/listingService';
import { reservationService } from '../services/reservationService';
import { adminService } from '../services/adminService';

describe('LastCall core business logic & services', () => {
  const baseNow = new Date('2026-12-22T20:00:00+05:30').getTime();

  beforeEach(() => {
    window.localStorage.clear();
    storageService.resetDemoData(baseNow);
  });

  it('formats INR and computes discount percentage only when valid', () => {
    expect(formatINR(89)).toBe('₹89');
    expect(calculateDiscountPercent(180, 90)).toBe(50);
    expect(calculateDiscountPercent(100, 100)).toBeNull();
    expect(calculateDiscountPercent(100, 120)).toBeNull();
    expect(calculateDiscountPercent(0, 50)).toBeNull();
    expect(calculateDiscountPercent(100, 0)).toBeNull();
  });

  it('validates partner listing payload against past windows and missing safety fields', () => {
    const validRes = validateListingPayload(
      {
        title: 'Rajma Chawal Bowl',
        description: 'Warm rajma chawal portion packed from unserved batch.',
        category: 'Meals',
        cuisine: 'North Indian',
        dietaryType: 'veg',
        imageUrl: '/images/paneer-bowl.jpg',
        originalPrice: 160,
        lastCallPrice: 79,
        quantityAvailable: 5,
        preparedAt: new Date(baseNow - 60 * 60_000).toISOString(),
        packedAt: new Date(baseNow - 15 * 60_000).toISOString(),
        pickupStart: new Date(baseNow + 10 * 60_000).toISOString(),
        pickupEnd: new Date(baseNow + 60 * 60_000).toISOString(),
        consumeBy: new Date(baseNow + 120 * 60_000).toISOString(),
        handlingInstructions: 'Keep sealed and reheat before consuming.',
        pickupInstructions: 'Counter 1',
        safetyConfirmed: true,
      },
      { nowMs: baseNow },
    );
    expect(validRes.isValid).toBe(true);

    const invalidRes = validateListingPayload(
      {
        title: 'AB',
        description: 'Short',
        category: 'Meals',
        cuisine: '',
        dietaryType: 'veg',
        imageUrl: '/images/paneer-bowl.jpg',
        originalPrice: 100,
        lastCallPrice: 120,
        quantityAvailable: 0,
        preparedAt: new Date(baseNow).toISOString(),
        packedAt: new Date(baseNow - 10 * 60_000).toISOString(),
        pickupStart: new Date(baseNow - 30 * 60_000).toISOString(),
        pickupEnd: new Date(baseNow - 20 * 60_000).toISOString(),
        consumeBy: '',
        handlingInstructions: '',
        pickupInstructions: '',
        safetyConfirmed: false,
      },
      { nowMs: baseNow },
    );

    expect(invalidRes.isValid).toBe(false);
    expect(invalidRes.errors.lastCallPrice).toBeTruthy();
    expect(invalidRes.errors.quantityAvailable).toBeTruthy();
    expect(invalidRes.errors.pickupStart).toBeTruthy();
    expect(invalidRes.errors.pickupEnd).toBeTruthy();
    expect(invalidRes.errors.consumeBy).toBeTruthy();
    expect(invalidRes.errors.safetyConfirmed).toBeTruthy();
  });

  it('prevents overselling when two requests compete for the last remaining portion', () => {
    // listing_002 starts with 6 available, 3 reserved, 1 handed over => 2 remaining
    const initial = listingService.getListingById('listing_002', baseNow);
    expect(getRemainingPortions(initial)).toBe(2);

    // Reserve 1 -> 1 remains
    const first = reservationService.createReservation(
      { listingId: 'listing_002', quantity: 1, studentId: 'student_001', studentName: 'Aarav' },
      baseNow,
    );
    expect(first.pickupCode).toMatch(/^LC-\d{4}$/);

    // Compete for the last portion with quantity 1 (should succeed) and another with 1 (must fail)
    const second = reservationService.createReservation(
      { listingId: 'listing_002', quantity: 1, studentId: 'student_002', studentName: 'Priya' },
      baseNow,
    );
    expect(second.status).toBe('reserved');

    const afterSoldOut = listingService.getListingById('listing_002', baseNow);
    expect(getRemainingPortions(afterSoldOut)).toBe(0);
    expect(getEffectiveListingStatus(afterSoldOut, baseNow)).toBe('sold_out');

    expect(() =>
      reservationService.createReservation(
        { listingId: 'listing_002', quantity: 1, studentId: 'student_003', studentName: 'Rohan' },
        baseNow,
      ),
    ).toThrow();

    const finalCheck = listingService.getListingById('listing_002', baseNow);
    expect(getRemainingPortions(finalCheck)).toBe(0);
  });

  it('restores stock and reactivates sold-out listing upon valid cancellation', () => {
    const res = reservationService.createReservation(
      { listingId: 'listing_002', quantity: 2, studentId: 'student_001', studentName: 'Aarav' },
      baseNow,
    );
    let listing = listingService.getListingById('listing_002', baseNow);
    expect(listing.effectiveStatus).toBe('sold_out');

    const cancelPolicy = canCancelReservation(res, listing, baseNow);
    expect(cancelPolicy.allowed).toBe(true);

    const cancelled = reservationService.cancelReservation(res.id, 'Changed plans', baseNow);
    expect(cancelled.status).toBe('cancelled');

    listing = listingService.getListingById('listing_002', baseNow);
    expect(listing.effectiveStatus).toBe('active');
    expect(getRemainingPortions(listing)).toBe(2);
  });

  it('verifies pickup code on handover and prevents lowering capacity below reserved units', () => {
    const orders = reservationService.getReservationsForRestaurant('rest_001', baseNow);
    const pending = orders.find((o) => o.status === 'reserved');
    expect(pending).toBeTruthy();

    expect(() => reservationService.confirmPickup(pending.id, 'LC-0000', baseNow)).toThrow();

    const pickedUp = reservationService.confirmPickup(pending.id, pending.pickupCode, baseNow);
    expect(pickedUp.status).toBe('picked_up');

    // Attempt to set quantityAvailable below locked count (reserved + handed over)
    const listing = listingService.getListingById(pending.listingId, baseNow);
    const locked = listing.quantityReserved + listing.quantityHandedOver;
    expect(() =>
      listingService.updateListing(listing.id, { quantityAvailable: locked - 1 }, baseNow),
    ).toThrow();
  });

  it('allows admin to review safety report and suspend the linked listing', () => {
    const reports = adminService.getSafetyReports(baseNow);
    const openReport = reports.find((r) => r.status === 'open');
    expect(openReport).toBeTruthy();

    adminService.reviewSafetyReport(
      openReport.id,
      { status: 'resolved', adminNote: 'Suspended for inspection', suspendListing: true },
      baseNow,
    );

    const suspendedListing = listingService.getListingById(openReport.listingId, baseNow);
    expect(suspendedListing.effectiveStatus).toBe('suspended');

    const activePublic = listingService.getActiveListings({}, baseNow);
    expect(activePublic.some((l) => l.id === openReport.listingId)).toBe(false);
  });
});
