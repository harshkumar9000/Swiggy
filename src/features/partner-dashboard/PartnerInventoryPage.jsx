import React, { useMemo, useState } from 'react';
import { Edit3, Minus, Pause, Play, Plus, Ban, CheckSquare } from 'lucide-react';
import { PartnerHeaderBar } from '../../components/restaurant/PartnerHeaderBar';
import { listingService } from '../../services/listingService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { DietaryMarker } from '../../components/ui/DietaryMarker';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatINR } from '../../utils/currency';
import { formatTimeWindow, toDateTimeLocalValue } from '../../utils/time';
import { getListingStatusTag, getReservedAndHandedOverCount } from '../../utils/availability';

export function PartnerInventoryPage() {
  const {
    activePartnerRestaurantId,
    dataVersion,
    updateListing,
    updateListingStatus,
    showToast,
  } = useApp();
  const nowMs = useNow(15000);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState('');

  const [statusModal, setStatusModal] = useState(null); // { listing, targetStatus, label }
  const [statusReason, setStatusReason] = useState('');

  const listings = useMemo(() => {
    return listingService.getAllListings(
      { restaurantId: activePartnerRestaurantId, preserveStatusMix: true },
      nowMs,
    );
  }, [activePartnerRestaurantId, dataVersion, nowMs]);

  const handleAdjustTotalQty = (listing, delta) => {
    const locked = getReservedAndHandedOverCount(listing);
    const nextTotal = listing.quantityAvailable + delta;
    if (nextTotal < locked || nextTotal < 1) {
      showToast({
        title: 'Cannot reduce stock further',
        description: `${locked} portion(s) are already reserved or handed over.`,
        tone: 'warning',
      });
      return;
    }
    try {
      updateListing(listing.id, { quantityAvailable: nextTotal });
      showToast({
        title: 'Inventory updated',
        description: `Total capacity for ${listing.title} is now ${nextTotal}.`,
        tone: 'success',
        durationMs: 2200,
      });
    } catch (err) {
      showToast({ title: 'Update failed', description: err.message, tone: 'danger' });
    }
  };

  const openEditModal = (listing) => {
    setEditTarget(listing);
    setEditError('');
    setEditForm({
      title: listing.title,
      description: listing.description,
      originalPrice: String(listing.originalPrice),
      lastCallPrice: String(listing.lastCallPrice),
      quantityAvailable: String(listing.quantityAvailable),
      pickupStart: toDateTimeLocalValue(listing.pickupStart),
      pickupEnd: toDateTimeLocalValue(listing.pickupEnd),
      consumeBy: toDateTimeLocalValue(listing.consumeBy),
      pickupInstructions: listing.pickupInstructions || '',
    });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      updateListing(editTarget.id, editForm);
      showToast({
        title: 'Listing updated',
        description: `${editTarget.title} changes saved.`,
        tone: 'success',
      });
      setEditTarget(null);
    } catch (err) {
      setEditError(err.message);
      if (err.validationErrors) {
        const firstMsg = Object.values(err.validationErrors)[0];
        if (firstMsg) setEditError(firstMsg);
      }
    }
  };

  const handleConfirmStatusChange = (e) => {
    e.preventDefault();
    if (!statusModal) return;
    try {
      updateListingStatus(
        statusModal.listing.id,
        statusModal.targetStatus,
        statusReason.trim() || statusModal.defaultReason,
      );
      showToast({
        title: `Listing marked ${statusModal.targetStatus}`,
        description: statusModal.listing.title,
        tone: 'info',
      });
      setStatusModal(null);
      setStatusReason('');
    } catch (err) {
      showToast({ title: 'Action failed', description: err.message, tone: 'danger' });
    }
  };

  const lockedOnEdit = editTarget ? getReservedAndHandedOverCount(editTarget) : 0;

  return (
    <div className="space-y-6">
      <PartnerHeaderBar
        title="Inventory Management"
        subtitle="Adjust available stock, pause offerings, or mark items sold out."
      />

      {listings.length === 0 ? (
        <EmptyState
          title="No listings for this partner yet"
          description="Create your first closing-time surplus listing to reach nearby students."
        />
      ) : (
        <div className="space-y-4">
          {listings.map((item) => {
            const tag = getListingStatusTag(item, nowMs);
            const locked = getReservedAndHandedOverCount(item);
            const isEditableStatus =
              item.effectiveStatus !== 'cancelled' &&
              item.effectiveStatus !== 'suspended' &&
              item.effectiveStatus !== 'expired';

            return (
              <article
                key={item.id}
                className="lc-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#f8efe6]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <DietaryMarker type={item.dietaryType} />
                      <h2 className="text-base font-bold text-lc-ink truncate">{item.title}</h2>
                      <Badge tone={tag.tone}>{tag.label}</Badge>
                    </div>
                    <p className="text-xs text-lc-muted">
                      {formatINR(item.lastCallPrice)}{' '}
                      <span className="line-through">{formatINR(item.originalPrice)}</span> ·
                      Window: {formatTimeWindow(item.pickupStart, item.pickupEnd)}
                    </p>
                    <p className="text-xs font-medium text-lc-ink/80">
                      Open: <strong>{item.remainingPortions}</strong> · Reserved:{' '}
                      <strong>{item.quantityReserved}</strong> · Handed over:{' '}
                      <strong>{item.quantityHandedOver || 0}</strong> (Total listed:{' '}
                      {item.quantityAvailable})
                    </p>
                    {item.statusReason && (
                      <p className="text-[11px] text-lc-muted italic">Note: {item.statusReason}</p>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isEditableStatus && (
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.1)]">
                      <button
                        type="button"
                        aria-label={`Decrease total quantity for ${item.title}`}
                        disabled={item.quantityAvailable <= Math.max(1, locked)}
                        onClick={() => handleAdjustTotalQty(item, -1)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-bold tabular-nums">
                        Total {item.quantityAvailable}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase total quantity for ${item.title}`}
                        onClick={() => handleAdjustTotalQty(item, 1)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {isEditableStatus && (
                    <Button size="sm" variant="outline" onClick={() => openEditModal(item)}>
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                  )}

                  {item.effectiveStatus === 'active' && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setStatusReason('');
                          setStatusModal({
                            listing: item,
                            targetStatus: 'paused',
                            label: 'Pause listing',
                            defaultReason: 'Paused temporarily by kitchen',
                          });
                        }}
                      >
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        Pause
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          updateListingStatus(item.id, 'sold_out', 'Marked sold out at counter');
                          showToast({
                            title: 'Marked sold out',
                            description: item.title,
                            tone: 'info',
                          });
                        }}
                      >
                        <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        Sold out
                      </Button>
                    </>
                  )}

                  {item.effectiveStatus === 'paused' && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        updateListingStatus(item.id, 'active', 'Resumed by partner');
                        showToast({
                          title: 'Listing resumed',
                          description: item.title,
                          tone: 'success',
                        });
                      }}
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Resume
                    </Button>
                  )}

                  {isEditableStatus && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-lc-danger hover:bg-[#FDECEB]"
                      onClick={() => {
                        setStatusReason('');
                        setStatusModal({
                          listing: item,
                          targetStatus: 'cancelled',
                          label: 'Cancel listing',
                          defaultReason: 'Cancelled by restaurant partner',
                        });
                      }}
                    >
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                      Cancel
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit ${editTarget?.title || 'listing'}`}
        subtitle={
          lockedOnEdit > 0
            ? `${lockedOnEdit} portion(s) already reserved — prices & safety fields are locked.`
            : 'Update quantity, pricing, or pickup details.'
        }
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            {lockedOnEdit > 0 && (
              <div className="p-3 rounded-xl bg-lc-orange-soft/70 border border-[#ffd4ae] text-xs text-lc-ink">
                Because students already reserved {lockedOnEdit} portion(s), only total stock (≥{' '}
                {lockedOnEdit}) and pickup instructions can be updated.
              </div>
            )}

            {lockedOnEdit === 0 && (
              <>
                <div>
                  <label htmlFor="edit-title" className="block text-xs font-bold mb-1">
                    Title
                  </label>
                  <input
                    id="edit-title"
                    type="text"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-orig" className="block text-xs font-bold mb-1">
                      Ref. price (₹)
                    </label>
                    <input
                      id="edit-orig"
                      type="number"
                      value={editForm.originalPrice || ''}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, originalPrice: e.target.value }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-lc" className="block text-xs font-bold mb-1">
                      LastCall price (₹)
                    </label>
                    <input
                      id="edit-lc"
                      type="number"
                      value={editForm.lastCallPrice || ''}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, lastCallPrice: e.target.value }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="edit-qty" className="block text-xs font-bold mb-1">
                Total portions offered (min {Math.max(1, lockedOnEdit)})
              </label>
              <input
                id="edit-qty"
                type="number"
                min={Math.max(1, lockedOnEdit)}
                step="1"
                value={editForm.quantityAvailable || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, quantityAvailable: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
            </div>

            <div>
              <label htmlFor="edit-pickup-note" className="block text-xs font-bold mb-1">
                Pickup instructions
              </label>
              <input
                id="edit-pickup-note"
                type="text"
                value={editForm.pickupInstructions || ''}
                onChange={(e) => setEditForm((f) => ({ ...f, pickupInstructions: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
            </div>

            {editError && <p className="text-xs text-lc-danger font-medium">{editError}</p>}

            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Pause / Cancel Reason Modal */}
      <Modal
        open={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        title={statusModal?.label || 'Update listing status'}
        subtitle={statusModal?.listing?.title}
      >
        {statusModal && (
          <form onSubmit={handleConfirmStatusChange} className="space-y-4">
            <div>
              <label htmlFor="status-reason" className="block text-sm font-medium mb-1.5">
                Reason (shown to ops/history)
              </label>
              <input
                id="status-reason"
                type="text"
                required
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder={statusModal.defaultReason}
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setStatusModal(null)}>
                Back
              </Button>
              <Button
                type="submit"
                variant={statusModal.targetStatus === 'cancelled' ? 'danger' : 'primary'}
              >
                Confirm
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
