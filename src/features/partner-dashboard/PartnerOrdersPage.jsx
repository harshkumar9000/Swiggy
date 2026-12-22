import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, PackageCheck, Search } from 'lucide-react';
import { PartnerHeaderBar } from '../../components/restaurant/PartnerHeaderBar';
import { reservationService } from '../../services/reservationService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatINR } from '../../utils/currency';
import { formatDateTimeShort, formatTimeWindow } from '../../utils/time';

const TABS = [
  { id: 'reserved', label: 'Awaiting Pickup' },
  { id: 'picked_up', label: 'Handed Over' },
  { id: 'closed', label: 'Cancelled / Expired' },
];

export function PartnerOrdersPage() {
  const { activePartnerRestaurantId, dataVersion, confirmPickup, showToast } = useApp();
  const nowMs = useNow(15000);
  const [tab, setTab] = useState('reserved');
  const [query, setQuery] = useState('');
  const [verifyOrder, setVerifyOrder] = useState(null);
  const [codeInput, setCodeInput] = useState('');
  const [verifyError, setVerifyError] = useState('');

  const allOrders = useMemo(() => {
    return reservationService.getReservationsForRestaurant(activePartnerRestaurantId, nowMs);
  }, [activePartnerRestaurantId, dataVersion, nowMs]);

  const counts = useMemo(() => {
    return {
      reserved: allOrders.filter((o) => o.status === 'reserved').length,
      picked_up: allOrders.filter((o) => o.status === 'picked_up').length,
      closed: allOrders.filter((o) => o.status !== 'reserved' && o.status !== 'picked_up').length,
    };
  }, [allOrders]);

  const visibleOrders = useMemo(() => {
    let list = allOrders.filter((o) => {
      if (tab === 'reserved') return o.status === 'reserved';
      if (tab === 'picked_up') return o.status === 'picked_up';
      return o.status !== 'reserved' && o.status !== 'picked_up';
    });
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.pickupCode.toLowerCase().includes(q) ||
          o.studentName.toLowerCase().includes(q) ||
          (o.listing?.title || '').toLowerCase().includes(q),
      );
    }
    return list;
  }, [allOrders, tab, query]);

  const handleConfirm = (e) => {
    e.preventDefault();
    if (!verifyOrder) return;
    try {
      confirmPickup(verifyOrder.id, codeInput);
      showToast({
        title: `Order ${verifyOrder.pickupCode} handed over`,
        description: 'Reservation status updated and recovered revenue recorded.',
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
        title="Reservation Queue & Handover"
        subtitle="Verify student pickup codes and review completed orders."
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Order queue tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium border cursor-pointer ${
                tab === t.id
                  ? 'bg-lc-orange text-white border-lc-orange font-bold'
                  : 'bg-white text-lc-ink border-[rgba(37,37,37,0.1)] hover:bg-lc-orange-soft/50'
              }`}
            >
              {t.label} ({counts[t.id] || 0})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-lc-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search by pickup code or student"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search code (LC-4821) or student..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[rgba(37,37,37,0.14)] text-sm"
          />
        </div>
      </div>

      {visibleOrders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders in this queue"
          description="Matching student reservations will appear here."
        />
      ) : (
        <div className="space-y-3">
          {visibleOrders.map((order) => (
            <article
              key={order.id}
              className="lc-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-lc-orange-soft text-lc-orange-dark">
                    {order.pickupCode}
                  </span>
                  <h2 className="text-base font-bold text-lc-ink">
                    {order.quantity} × {order.listing?.title || 'Item'}
                  </h2>
                  <Badge
                    tone={
                      order.status === 'picked_up'
                        ? 'success'
                        : order.status === 'reserved'
                          ? 'orange'
                          : 'muted'
                    }
                  >
                    {order.status === 'picked_up'
                      ? 'Handed over'
                      : order.status === 'reserved'
                        ? 'Awaiting pickup'
                        : order.status}
                  </Badge>
                </div>

                <p className="text-xs text-lc-muted">
                  Student: <strong className="text-lc-ink">{order.studentName}</strong> · Total:{' '}
                  <strong className="text-lc-ink">{formatINR(order.totalPrice)}</strong> · Reserved{' '}
                  {formatDateTimeShort(order.createdAt)}
                </p>

                {order.listing && (
                  <p className="text-xs text-lc-muted">
                    Pickup window:{' '}
                    {formatTimeWindow(order.listing.pickupStart, order.listing.pickupEnd)}
                  </p>
                )}
              </div>

              <div className="shrink-0">
                {order.status === 'reserved' ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setVerifyOrder(order);
                      setCodeInput('');
                      setVerifyError('');
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Verify &amp; Hand Over
                  </Button>
                ) : order.pickedUpAt ? (
                  <span className="text-xs font-medium text-lc-success">
                    Handed over {formatDateTimeShort(order.pickedUpAt)}
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(verifyOrder)}
        onClose={() => setVerifyOrder(null)}
        title="Verify pickup code"
        subtitle={
          verifyOrder
            ? `${verifyOrder.studentName} · ${verifyOrder.quantity} × ${verifyOrder.listing?.title}`
            : ''
        }
      >
        {verifyOrder && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <p className="text-xs text-lc-muted">
              Confirm the student&apos;s code (demo hint:{' '}
              <strong className="font-mono text-lc-ink">{verifyOrder.pickupCode}</strong>) to mark
              handed over.
            </p>
            <div>
              <label htmlFor="partner-verify-code" className="block text-sm font-medium mb-1">
                Pickup code
              </label>
              <input
                id="partner-verify-code"
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  setVerifyError('');
                }}
                placeholder="LC-XXXX"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white font-mono text-base uppercase"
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
                Mark handed over
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
