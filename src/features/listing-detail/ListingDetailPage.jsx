import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Flag,
  Heart,
  Info,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { listingService } from '../../services/listingService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { FoodImage } from '../../components/food/FoodImage';
import { DietaryMarker } from '../../components/ui/DietaryMarker';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CountdownText } from '../../components/food/CountdownText';
import { ReserveModal } from '../../components/food/ReserveModal';
import { ReportConcernModal } from '../../components/food/ReportConcernModal';
import { ErrorState } from '../../components/feedback/ErrorState';
import { formatINR } from '../../utils/currency';
import { formatDateTimeShort, formatTimeWindow } from '../../utils/time';
import {
  CANCELLATION_CUTOFF_MINUTES,
  getListingStatusTag,
  isListingReservable,
} from '../../utils/availability';

export function ListingDetailPage() {
  const { id } = useParams();
  const nowMs = useNow(5000);
  const { dataVersion, savedListingIds, toggleSavedListing } = useApp();

  const [quantity, setQuantity] = useState(1);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const listing = useMemo(() => {
    return listingService.getListingById(id, nowMs);
  }, [id, dataVersion, nowMs]);

  if (!listing) {
    return (
      <div className="py-10">
        <ErrorState
          title="Listing not found"
          message="This offer may have been removed or reset."
        />
        <div className="text-center mt-4">
          <Link to="/" className="text-sm font-bold text-lc-orange-dark hover:underline">
            ← Back to campus offers
          </Link>
        </div>
      </div>
    );
  }

  const isSaved = savedListingIds.includes(listing.id);
  const statusTag = getListingStatusTag(listing, nowMs);
  const reservableCheck = isListingReservable(listing, quantity, nowMs, listing.restaurant);
  const maxSelectable = Math.max(1, listing.remainingPortions);
  const safeQty = Math.min(quantity, maxSelectable);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-lc-ink/80 hover:text-lc-orange-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to campus offers
        </Link>

        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-lc-muted hover:text-lc-danger transition-colors cursor-pointer"
        >
          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          Report a concern
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left column: photo, description & food safety transparency */}
        <div className="lg:col-span-7 space-y-5">
          <div className="lc-card overflow-hidden relative">
            <FoodImage
              src={listing.imageUrl}
              alt={listing.title}
              aspectClass="aspect-[16/10]"
            />
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <Badge tone={statusTag.tone} className="shadow-sm">
                {statusTag.label}
              </Badge>
              {listing.discountPercent && (
                <Badge tone="solidOrange" className="shadow-sm">
                  {listing.discountPercent}% OFF
                </Badge>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleSavedListing(listing.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? 'Remove from saved' : 'Save offer'}
              className={`absolute top-4 right-4 w-10 h-10 rounded-full lc-glass flex items-center justify-center cursor-pointer ${
                isSaved ? 'text-lc-danger bg-white' : 'text-lc-ink hover:text-lc-orange'
              }`}
            >
              <Heart className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          </div>

          <div className="lc-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DietaryMarker type={listing.dietaryType} showLabel />
                <span className="text-xs text-lc-muted">•</span>
                <span className="text-xs font-medium text-lc-muted">
                  {listing.category} · {listing.cuisine}
                </span>
              </div>
              <CountdownText pickupEnd={listing.pickupEnd} />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-lc-ink">{listing.title}</h1>
              <p className="text-sm sm:text-base text-lc-ink/80 mt-2 leading-relaxed">
                {listing.description}
              </p>
            </div>

            {/* Restaurant info */}
            <div className="p-4 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-bold text-lc-ink flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-lc-orange" aria-hidden="true" />
                  {listing.restaurant?.name}
                </p>
                <p className="text-xs text-lc-muted flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-lc-orange shrink-0" aria-hidden="true" />
                  {listing.restaurant?.address} ({listing.restaurant?.distanceKm} km away)
                </p>
              </div>
              <div className="text-xs text-lc-muted sm:text-right">
                <p>Closing time: {listing.restaurant?.closingTime}</p>
                <p className="text-lc-ink font-medium mt-0.5">
                  {listing.restaurant?.campusArea}
                </p>
              </div>
            </div>

            {/* Allergens */}
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-lc-ink flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-lc-warning" aria-hidden="true" />
                Partner-declared allergens
              </h2>
              <div className="flex flex-wrap gap-2">
                {listing.allergens && listing.allergens.length > 0 ? (
                  listing.allergens.map((allergen) => (
                    <Badge key={allergen} tone="warning">
                      Contains {allergen}
                    </Badge>
                  ))
                ) : (
                  <Badge tone="muted">No common allergens declared by partner</Badge>
                )}
              </div>
            </div>
          </div>

          {/* Partner-provided Food Preparation, Packing & Handling Details */}
          <div className="lc-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-lc-ink flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-lc-orange" aria-hidden="true" />
                Preparation, pickup &amp; handling details
              </h2>
              <Badge tone="muted">Partner-provided</Badge>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)]">
                <dt className="text-xs text-lc-muted">Preparation time</dt>
                <dd className="font-bold text-lc-ink mt-0.5">
                  {formatDateTimeShort(listing.preparedAt)}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)]">
                <dt className="text-xs text-lc-muted">Packing time</dt>
                <dd className="font-bold text-lc-ink mt-0.5">
                  {formatDateTimeShort(listing.packedAt)}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)]">
                <dt className="text-xs text-lc-muted">Pickup window</dt>
                <dd className="font-bold text-lc-ink mt-0.5">
                  {formatTimeWindow(listing.pickupStart, listing.pickupEnd)}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-lc-orange-soft/60 border border-[#ffd4ae]">
                <dt className="text-xs text-lc-orange-dark font-medium">
                  Partner-confirmed consume-by
                </dt>
                <dd className="font-bold text-lc-ink mt-0.5">
                  {formatDateTimeShort(listing.consumeBy)}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 text-xs text-lc-ink/85">
              <p>
                <strong>Handling instructions:</strong> {listing.handlingInstructions}
              </p>
              <p>
                <strong>Pickup counter note:</strong>{' '}
                {listing.pickupInstructions || listing.restaurant?.pickupNote}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#F8F6F2] border border-[rgba(37,37,37,0.08)] flex items-start gap-2.5 text-xs text-lc-muted leading-relaxed">
              <Info className="w-4 h-4 text-lc-ink shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Eligibility &amp; safety notice: The restaurant partner confirmed this listing
                contains unserved, properly stored surplus food and supplied the times above.
                LastCall does not independently certify food safety.
              </span>
            </div>
          </div>
        </div>

        {/* Right column: Sticky reservation panel */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="lc-card p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-lc-muted">LastCall price</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-black text-lc-ink">
                    {formatINR(listing.lastCallPrice)}
                  </span>
                  {listing.originalPrice > listing.lastCallPrice && (
                    <span className="text-sm text-lc-muted line-through">
                      {formatINR(listing.originalPrice)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-lc-muted mt-0.5">
                  Reference restaurant menu price: {formatINR(listing.originalPrice)}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-lc-ink bg-lc-orange-soft px-2.5 py-1 rounded-full">
                  <PackageCheck className="w-3.5 h-3.5 text-lc-orange-dark" aria-hidden="true" />
                  {listing.remainingPortions} remaining
                </span>
              </div>
            </div>

            {/* Fulfilment mode */}
            <div className="p-3.5 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.08)] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-lc-ink flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-lc-orange" aria-hidden="true" />
                  Campus Pickup
                </span>
                <span className="font-bold text-lc-success">₹0 fee</span>
              </div>
              <p className="text-lc-muted flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-lc-muted shrink-0" aria-hidden="true" />
                Delivery is disabled for this campus pickup pilot.
              </p>
            </div>

            {/* Quantity selector */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-[rgba(37,37,37,0.1)]">
              <div>
                <p className="text-sm font-bold text-lc-ink">Select quantity</p>
                <p className="text-xs text-lc-muted">
                  {listing.remainingPortions > 0
                    ? `Up to ${listing.remainingPortions} portion(s)`
                    : 'Currently unavailable'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={safeQty <= 1 || listing.remainingPortions === 0}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-xl border border-[rgba(37,37,37,0.14)] flex items-center justify-center text-lc-ink disabled:opacity-40 hover:bg-lc-orange-soft cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold text-base tabular-nums">
                  {listing.remainingPortions === 0 ? 0 : safeQty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={safeQty >= listing.remainingPortions}
                  onClick={() => setQuantity((q) => Math.min(listing.remainingPortions, q + 1))}
                  className="w-9 h-9 rounded-xl border border-[rgba(37,37,37,0.14)] flex items-center justify-center text-lc-ink disabled:opacity-40 hover:bg-lc-orange-soft cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Transparency & cancellation */}
            <div className="text-xs text-lc-muted space-y-1.5 leading-relaxed">
              <p>
                <strong>Cancellation rule:</strong> Free ₹0 cancellation up to{' '}
                {CANCELLATION_CUTOFF_MINUTES} minutes before pickup window closes (
                {formatTimeWindow(listing.pickupStart, listing.pickupEnd)}).
              </p>
              <p>
                <strong>Total at pickup:</strong>{' '}
                <strong className="text-lc-ink">
                  {formatINR(listing.lastCallPrice * (listing.remainingPortions === 0 ? 0 : safeQty))}
                </strong>{' '}
                (no hidden packaging charges).
              </p>
            </div>

            {!reservableCheck.ok && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#FDECEB] border border-[#f5c0bc] text-xs font-medium text-lc-danger"
              >
                {reservableCheck.reason}
              </div>
            )}

            <Button
              size="lg"
              className="w-full"
              disabled={!reservableCheck.ok}
              onClick={() => setReserveOpen(true)}
            >
              {reservableCheck.ok
                ? `Reserve for pickup · ${formatINR(listing.lastCallPrice * safeQty)}`
                : statusTag.label}
            </Button>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="w-full py-2 text-xs font-medium text-lc-muted hover:text-lc-danger transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              Report a safety or listing concern
            </button>
          </div>
        </aside>
      </div>

      <ReserveModal
        open={reserveOpen}
        onClose={() => setReserveOpen(false)}
        listing={listing}
        initialQuantity={safeQty}
      />

      <ReportConcernModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        listing={listing}
      />
    </div>
  );
}
