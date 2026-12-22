import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, Minus, Plus, ShieldCheck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { DietaryMarker } from '../ui/DietaryMarker';
import { PickupQrToken } from './PickupQrToken';
import { formatINR } from '../../utils/currency';
import { formatTimeWindow } from '../../utils/time';
import { CANCELLATION_CUTOFF_MINUTES, getRemainingPortions } from '../../utils/availability';
import { useApp } from '../../store/AppContext';

export function ReserveModal({ open, onClose, listing, initialQuantity = 1 }) {
  const { createReservation, studentProfile, showToast } = useApp();
  const [quantity, setQuantity] = useState(initialQuantity);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reservation, setReservation] = useState(null);
  const wasOpenRef = useRef(false);

  const remaining = listing ? getRemainingPortions(listing) : 0;

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setQuantity(Math.min(Math.max(1, initialQuantity), Math.max(1, remaining)));
      setError('');
      setReservation(null);
      setSubmitting(false);
    }
    wasOpenRef.current = open;
  }, [open, initialQuantity, remaining]);

  if (!listing) return null;

  const total = listing.lastCallPrice * quantity;

  const handleConfirm = () => {
    setError('');
    setSubmitting(true);
    try {
      const created = createReservation({
        listingId: listing.id,
        quantity,
        studentId: studentProfile?.id || 'student_001',
        studentName: studentProfile?.name || 'Demo Student',
      });
      setReservation(created);
      showToast({
        title: `Reserved! Code ${created.pickupCode}`,
        description: `${created.quantity}x ${listing.title} held for pickup.`,
        tone: 'success',
      });
    } catch (err) {
      setError(err.message || 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={reservation ? 'Reservation confirmed!' : 'Review & reserve for pickup'}
      subtitle={
        reservation
          ? 'Show this pickup code at the restaurant counter'
          : `${listing.restaurant?.name || 'Campus partner'} · ${listing.restaurant?.campusArea || 'Demo Campus'}`
      }
    >
      {!reservation ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.08)]">
            <img
              src={listing.imageUrl}
              alt={listing.title}
              className="w-16 h-16 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <DietaryMarker type={listing.dietaryType} />
                <h3 className="text-sm font-bold text-lc-ink truncate">{listing.title}</h3>
              </div>
              <p className="text-xs text-lc-muted mt-0.5">{listing.restaurant?.name}</p>
              <p className="text-xs text-lc-orange-dark font-medium mt-1">
                {formatINR(listing.lastCallPrice)} per portion · {remaining} available
              </p>
            </div>
          </div>

          {/* Quantity selector */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-[rgba(37,37,37,0.1)] bg-white">
            <div>
              <p className="text-sm font-bold text-lc-ink">Portions</p>
              <p className="text-xs text-lc-muted">Max {remaining} available right now</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-xl border border-[rgba(37,37,37,0.14)] flex items-center justify-center text-lc-ink disabled:opacity-40 hover:bg-lc-orange-soft cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-bold text-base tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= remaining}
                onClick={() => setQuantity((q) => Math.min(remaining, q + 1))}
                className="w-9 h-9 rounded-xl border border-[rgba(37,37,37,0.14)] flex items-center justify-center text-lc-ink disabled:opacity-40 hover:bg-lc-orange-soft cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Breakdown */}
          <div className="p-3.5 rounded-2xl bg-white border border-[rgba(37,37,37,0.08)] space-y-2 text-sm">
            <div className="flex justify-between text-lc-muted">
              <span>
                {quantity} × {formatINR(listing.lastCallPrice)}
              </span>
              <span className="text-lc-ink font-medium">{formatINR(total)}</span>
            </div>
            <div className="flex justify-between text-lc-muted">
              <span>Campus pickup fee</span>
              <span className="text-lc-success font-medium">₹0</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[rgba(37,37,37,0.08)] font-bold text-base text-lc-ink">
              <span>Total payable at pickup (Demo)</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          {/* Pickup & Policy */}
          <div className="space-y-2 text-xs text-lc-muted bg-lc-orange-soft/60 p-3.5 rounded-2xl border border-[#ffd4ae]">
            <p className="flex items-center gap-2 text-lc-ink font-medium">
              <Clock className="w-4 h-4 text-lc-orange-dark shrink-0" aria-hidden="true" />
              Pickup window: {formatTimeWindow(listing.pickupStart, listing.pickupEnd)}
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-lc-orange-dark shrink-0 mt-0.5" aria-hidden="true" />
              <span>{listing.pickupInstructions || listing.restaurant?.pickupNote}</span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck
                className="w-4 h-4 text-lc-orange-dark shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Free ₹0 cancellation up to {CANCELLATION_CUTOFF_MINUTES} min before pickup closes.
                Partner-stated consume-by deadline applies.
              </span>
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDECEB] border border-[#f5c0bc] text-xs font-medium text-lc-danger"
            >
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-[1.5]"
              loading={submitting}
              disabled={remaining < 1}
              onClick={handleConfirm}
            >
              Confirm reservation · {formatINR(total)}
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center space-y-4 py-1">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E9F7EF] text-lc-success text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            Held in demo inventory
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-lc-muted">Pickup Code</p>
            <p className="text-3xl font-black tracking-widest text-lc-orange-dark mt-1">
              {reservation.pickupCode}
            </p>
          </div>

          <div className="flex justify-center">
            <PickupQrToken code={reservation.pickupCode} size={136} />
          </div>

          <div className="p-3.5 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.08)] text-left text-xs space-y-1.5">
            <p className="font-bold text-lc-ink text-sm">
              {reservation.quantity} × {listing.title} ({formatINR(reservation.totalPrice)})
            </p>
            <p className="text-lc-muted">
              <strong>Where:</strong> {listing.restaurant?.name} —{' '}
              {listing.pickupInstructions || listing.restaurant?.pickupNote}
            </p>
            <p className="text-lc-muted">
              <strong>When:</strong> {formatTimeWindow(listing.pickupStart, listing.pickupEnd)}
            </p>
          </div>

          <div className="flex gap-2.5 pt-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Keep browsing
            </Button>
            <Link
              to="/reservations"
              onClick={onClose}
              className="flex-1 inline-flex items-center justify-center h-10 px-4 rounded-xl text-sm font-bold bg-lc-orange hover:bg-lc-orange-dark text-white transition-colors"
            >
              My Reservations
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
