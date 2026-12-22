import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Package,
  PackageCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PartnerHeaderBar } from '../../components/restaurant/PartnerHeaderBar';
import { listingService } from '../../services/listingService';
import { reservationService } from '../../services/reservationService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { formatINR } from '../../utils/currency';
import { formatTimeWindow } from '../../utils/time';
import { getListingStatusTag } from '../../utils/availability';

export function PartnerOverviewPage() {
  const { activePartnerRestaurantId, dataVersion, confirmPickup, showToast } = useApp();
  const nowMs = useNow(15000);
  const [verifyOrder, setVerifyOrder] = useState(null);
  const [codeInput, setCodeInput] = useState('');
  const [verifyError, setVerifyError] = useState('');

  const partnerListings = useMemo(() => {
    return listingService.getAllListings({ restaurantId: activePartnerRestaurantId }, nowMs);
  }, [activePartnerRestaurantId, dataVersion, nowMs]);

  const partnerOrders = useMemo(() => {
    return reservationService.getReservationsForRestaurant(activePartnerRestaurantId, nowMs);
  }, [activePartnerRestaurantId, dataVersion, nowMs]);

  const metrics = useMemo(() => {
    const activeListings = partnerListings.filter((l) => l.effectiveStatus === 'active').length;
    const availablePortions = partnerListings
      .filter((l) => l.effectiveStatus === 'active')
      .reduce((sum, l) => sum + l.remainingPortions, 0);
    const reservedPortions = partnerListings.reduce((sum, l) => sum + (l.quantityReserved || 0), 0);
    const handedOverPortions = partnerListings.reduce(
      (sum, l) => sum + (l.quantityHandedOver || 0),
      0,
    );
    const recoveredSales = partnerOrders
      .filter((o) => o.status === 'picked_up')
      .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

    return {
      activeListings,
      availablePortions,
      reservedPortions,
      handedOverPortions,
      recoveredSales,
    };
  }, [partnerListings, partnerOrders]);

  const pendingOrders = partnerOrders.filter((o) => o.status === 'reserved').slice(0, 5);

  const openVerifyModal = (order) => {
    setVerifyOrder(order);
    setCodeInput('');
    setVerifyError('');
  };

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    if (!verifyOrder) return;
    try {
      confirmPickup(verifyOrder.id, codeInput);
      showToast({
        title: `Handover confirmed (${verifyOrder.pickupCode})`,
        description: `${verifyOrder.quantity}x ${verifyOrder.listing?.title} marked picked up.`,
        tone: 'success',
      });
      setVerifyOrder(null);
    } catch (err) {
      setVerifyError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PartnerHeaderBar
        title="Partner Overview"
        subtitle="Manage closing-time surplus inventory and verify student counter pickups."
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lc-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-lc-muted">
            <span>Active listings</span>
            <Sparkles className="w-4 h-4 text-lc-orange" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-lc-ink mt-2 tabular-nums">
            {metrics.activeListings}
          </p>
          <p className="text-xs text-lc-muted mt-1">{partnerListings.length} total today</p>
        </div>

        <div className="lc-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-lc-muted">
            <span>Available portions</span>
            <Package className="w-4 h-4 text-lc-orange" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-lc-orange-dark mt-2 tabular-nums">
            {metrics.availablePortions}
          </p>
          <p className="text-xs text-lc-muted mt-1">Open for student claims</p>
        </div>

        <div className="lc-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-lc-muted">
            <span>Reserved portions</span>
            <ClipboardList className="w-4 h-4 text-lc-warning" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-lc-ink mt-2 tabular-nums">
            {metrics.reservedPortions}
          </p>
          <p className="text-xs text-lc-muted mt-1">
            {metrics.handedOverPortions} already handed over
          </p>
        </div>

        <div className="lc-card p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-lc-muted">
            <span>Sales recovered</span>
            <IndianRupee className="w-4 h-4 text-lc-success" aria-hidden="true" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-lc-success mt-2 tabular-nums">
            {formatINR(metrics.recoveredSales)}
          </p>
          <p className="text-[11px] text-lc-muted mt-1">Demo / simulated from handovers</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Incoming Reservation Queue */}
        <section className="lg:col-span-7 lc-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-lc-ink">Awaiting pickup verification</h2>
              <p className="text-xs text-lc-muted">
                Ask the student for their LC-XXXX pickup code before handing over food.
              </p>
            </div>
            <Link
              to="/partner/orders"
              className="text-xs font-bold text-lc-orange-dark hover:underline inline-flex items-center gap-1"
            >
              All orders <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.06)] text-sm text-lc-muted">
              No pending pickups right now.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-3.5 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-[rgba(37,37,37,0.1)] text-lc-orange-dark">
                        {order.pickupCode}
                      </span>
                      <span className="text-sm font-bold text-lc-ink truncate">
                        {order.quantity} × {order.listing?.title}
                      </span>
                    </div>
                    <p className="text-xs text-lc-muted mt-1">
                      Student: {order.studentName} · {formatINR(order.totalPrice)} · Window:{' '}
                      {order.listing
                        ? formatTimeWindow(order.listing.pickupStart, order.listing.pickupEnd)
                        : '—'}
                    </p>
                  </div>
                  <Button size="sm" onClick={() => openVerifyModal(order)}>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Verify &amp; Hand Over
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Inventory Snapshot */}
        <section className="lg:col-span-5 lc-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-lc-ink">Today&apos;s inventory status</h2>
            <Link
              to="/partner/listings"
              className="text-xs font-bold text-lc-orange-dark hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {partnerListings.map((item) => {
              const tag = getListingStatusTag(item, nowMs);
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-lc-bg border border-[rgba(37,37,37,0.06)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-lc-ink truncate">{item.title}</p>
                    <p className="text-xs text-lc-muted mt-0.5">
                      {item.remainingPortions} open · {item.quantityReserved} reserved ·{' '}
                      {item.quantityHandedOver || 0} picked up
                    </p>
                  </div>
                  <Badge tone={tag.tone}>{tag.label}</Badge>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 rounded-2xl bg-lc-orange-soft/70 border border-[#ffd4ae] flex items-start gap-2.5 text-xs text-lc-ink/85 leading-relaxed">
            <ShieldCheck
              className="w-4 h-4 text-lc-orange-dark shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              <strong>Partner responsibility:</strong> List only unserved, unexposed surplus food
              stored within compliant holding limits. Partners are responsible for accurate
              allergen and consume-by entries.
            </span>
          </div>
        </section>
      </div>

      {/* Handover Verification Modal */}
      <Modal
        open={Boolean(verifyOrder)}
        onClose={() => setVerifyOrder(null)}
        title="Verify student pickup code"
        subtitle={
          verifyOrder
            ? `${verifyOrder.quantity} × ${verifyOrder.listing?.title} for ${verifyOrder.studentName}`
            : ''
        }
      >
        {verifyOrder && (
          <form onSubmit={handleVerifySubmit} className="space-y-4">
            <p className="text-xs text-lc-muted">
              Enter the pickup code shown on the student&apos;s screen (demo hint:{' '}
              <strong className="font-mono text-lc-ink">{verifyOrder.pickupCode}</strong>).
            </p>
            <div>
              <label htmlFor="verify-code-input" className="block text-sm font-medium mb-1.5">
                Pickup code
              </label>
              <input
                id="verify-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  setVerifyError('');
                }}
                placeholder="e.g. LC-4821"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white font-mono text-base uppercase tracking-wider"
                autoFocus
              />
              {verifyError && <p className="text-xs text-lc-danger mt-1">{verifyError}</p>}
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setVerifyOrder(null)}>
                Cancel
              </Button>
              <Button type="submit">
                <PackageCheck className="w-4 h-4" aria-hidden="true" />
                Confirm handover
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
