import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Flag, MapPin, QrCode, XCircle } from 'lucide-react';
import { reservationService } from '../../services/reservationService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { CountdownText } from '../../components/food/CountdownText';
import { PickupQrToken } from '../../components/food/PickupQrToken';
import { ReportConcernModal } from '../../components/food/ReportConcernModal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatINR } from '../../utils/currency';
import { formatDateTimeShort, formatTimeWindow } from '../../utils/time';
import { canCancelReservation } from '../../utils/availability';

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'closed', label: 'Cancelled / Expired' },
];

const STATUS_BADGES = {
  reserved: { label: 'Ready for pickup', tone: 'orange' },
  picked_up: { label: 'Handed over', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
  expired: { label: 'Expired', tone: 'danger' },
  no_show: { label: 'No show', tone: 'danger' },
};

export function ReservationsPage() {
  const { studentProfile, dataVersion, cancelReservation, showToast } = useApp();
  const nowMs = useNow(15000);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [codeModalOrder, setCodeModalOrder] = useState(null);
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState(null);
  const [reportOrder, setReportOrder] = useState(null);

  const allOrders = useMemo(() => {
    return reservationService.getReservationsForStudent(
      studentProfile?.id || 'student_001',
      nowMs,
    );
  }, [studentProfile?.id, dataVersion, nowMs]);

  const grouped = useMemo(() => {
    return {
      upcoming: allOrders.filter((o) => o.status === 'reserved'),
      completed: allOrders.filter((o) => o.status === 'picked_up'),
      closed: allOrders.filter(
        (o) => o.status === 'cancelled' || o.status === 'expired' || o.status === 'no_show',
      ),
    };
  }, [allOrders]);

  const visibleOrders = grouped[activeTab] || [];

  const handleConfirmCancel = () => {
    if (!cancelConfirmOrder) return;
    try {
      cancelReservation(cancelConfirmOrder.id, 'Cancelled by student before pickup cutoff');
      showToast({
        title: 'Reservation cancelled',
        description: `${cancelConfirmOrder.quantity} portion(s) returned to available inventory.`,
        tone: 'info',
      });
      setCancelConfirmOrder(null);
    } catch (err) {
      showToast({
        title: 'Could not cancel',
        description: err.message,
        tone: 'danger',
      });
      setCancelConfirmOrder(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-lc-ink flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-lc-orange" aria-hidden="true" />
            My Reservations
          </h1>
          <p className="text-sm text-lc-muted mt-0.5">
            Track pickup codes, deadlines, and past campus collections.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center h-10 px-4 rounded-xl text-sm font-bold bg-lc-orange-soft text-lc-orange-dark hover:bg-[#ffe3ca] transition-colors"
        >
          Find more offers
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Reservation status tabs">
        {TABS.map((tab) => {
          const count = grouped[tab.id]?.length || 0;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-lc-orange text-white border-lc-orange shadow-[0_6px_14px_rgba(252,128,25,0.25)] font-bold'
                  : 'bg-white text-lc-ink border-[rgba(37,37,37,0.1)] hover:bg-lc-orange-soft/50'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {visibleOrders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={`No ${TABS.find((t) => t.id === activeTab)?.label.toLowerCase()} reservations`}
          description="When you reserve an end-of-day meal near campus, your pickup code appears here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleOrders.map((order) => {
            const badge = STATUS_BADGES[order.status] || STATUS_BADGES.reserved;
            const cancelPolicy = canCancelReservation(order, order.listing, nowMs);

            return (
              <article key={order.id} className="lc-card p-4 sm:p-5 space-y-4">
                <div className="flex items-start gap-3.5">
                  <img
                    src={order.listing?.imageUrl || '/images/paneer-bowl.jpg'}
                    alt={order.listing?.title || 'Reserved food'}
                    className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#f8efe6]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      <span className="text-xs font-mono font-bold text-lc-muted">
                        #{order.pickupCode}
                      </span>
                    </div>

                    <Link
                      to={order.listing ? `/listing/${order.listing.id}` : '/'}
                      className="block mt-1.5"
                    >
                      <h2 className="text-base font-bold text-lc-ink hover:text-lc-orange-dark transition-colors truncate">
                        {order.listing?.title || 'Campus Surplus Box'}
                      </h2>
                    </Link>

                    <p className="text-xs text-lc-muted flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-lc-orange shrink-0" aria-hidden="true" />
                      {order.restaurant?.name} · {order.restaurant?.campusArea}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.06)] text-xs">
                  <div>
                    <span className="text-lc-muted block">Quantity &amp; Total</span>
                    <strong className="text-lc-ink font-bold">
                      {order.quantity} × {formatINR(order.unitPrice)} = {formatINR(order.totalPrice)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-lc-muted block">Pickup Window</span>
                    <strong className="text-lc-ink font-medium">
                      {order.listing
                        ? formatTimeWindow(order.listing.pickupStart, order.listing.pickupEnd)
                        : '—'}
                    </strong>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="text-lc-muted block">
                      {order.status === 'picked_up' ? 'Collected at' : 'Status timer'}
                    </span>
                    {order.status === 'reserved' && order.listing ? (
                      <CountdownText pickupEnd={order.listing.pickupEnd} />
                    ) : order.pickedUpAt ? (
                      <strong className="text-lc-success font-medium">
                        {formatDateTimeShort(order.pickedUpAt)}
                      </strong>
                    ) : (
                      <strong className="text-lc-muted font-medium">
                        {order.cancelReason || 'Closed'}
                      </strong>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === 'reserved' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => setCodeModalOrder(order)}
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        View Pickup Code
                      </Button>
                    )}

                    {order.status === 'reserved' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!cancelPolicy.allowed}
                        title={cancelPolicy.reason}
                        onClick={() => setCancelConfirmOrder(order)}
                      >
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        Cancel
                      </Button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setReportOrder(order)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-lc-muted hover:text-lc-danger cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    Report concern
                  </button>
                </div>

                {order.status === 'reserved' && !cancelPolicy.allowed && (
                  <p className="text-[11px] text-lc-muted">{cancelPolicy.reason}</p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pickup Code Modal */}
      <Modal
        open={Boolean(codeModalOrder)}
        onClose={() => setCodeModalOrder(null)}
        title="Show at restaurant counter"
        subtitle={codeModalOrder?.restaurant?.name}
      >
        {codeModalOrder && (
          <div className="text-center space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-lc-muted">
                Pickup Code
              </p>
              <p className="text-4xl font-black tracking-widest text-lc-orange-dark mt-1">
                {codeModalOrder.pickupCode}
              </p>
            </div>
            <div className="flex justify-center">
              <PickupQrToken code={codeModalOrder.pickupCode} size={156} />
            </div>
            <div className="p-3.5 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.08)] text-left text-xs space-y-1.5">
              <p className="font-bold text-lc-ink text-sm">
                {codeModalOrder.quantity} × {codeModalOrder.listing?.title}
              </p>
              <p className="text-lc-muted">
                <strong>Counter:</strong>{' '}
                {codeModalOrder.listing?.pickupInstructions ||
                  codeModalOrder.restaurant?.pickupNote}
              </p>
              <p className="text-lc-muted">
                <strong>Deadline:</strong>{' '}
                {codeModalOrder.listing
                  ? formatTimeWindow(
                      codeModalOrder.listing.pickupStart,
                      codeModalOrder.listing.pickupEnd,
                    )
                  : '—'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#E9F7EF] text-lc-success text-xs font-medium flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              Partner enters this code to mark your order handed over.
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel confirmation modal */}
      <Modal
        open={Boolean(cancelConfirmOrder)}
        onClose={() => setCancelConfirmOrder(null)}
        title="Cancel reservation?"
        subtitle="Portions will immediately return to campus inventory."
      >
        {cancelConfirmOrder && (
          <div className="space-y-4">
            <p className="text-sm text-lc-ink/85">
              Are you sure you want to cancel{' '}
              <strong>
                {cancelConfirmOrder.quantity} × {cancelConfirmOrder.listing?.title}
              </strong>{' '}
              ({cancelConfirmOrder.pickupCode})? Cancellation fee is ₹0.
            </p>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setCancelConfirmOrder(null)}>
                Keep reservation
              </Button>
              <Button variant="danger" onClick={handleConfirmCancel}>
                Confirm cancellation
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ReportConcernModal
        open={Boolean(reportOrder)}
        onClose={() => setReportOrder(null)}
        listing={reportOrder?.listing}
        restaurantId={reportOrder?.restaurantId}
      />
    </div>
  );
}
