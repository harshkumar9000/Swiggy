import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Package,
  ShieldCheck,
  Store,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminService } from '../../services/adminService';
import { listingService } from '../../services/listingService';
import { reservationService } from '../../services/reservationService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { formatINR } from '../../utils/currency';
import { formatDateTimeShort } from '../../utils/time';
import { getListingStatusTag } from '../../utils/availability';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'reports', label: 'Safety Reports' },
  { id: 'listings', label: 'Listings' },
  { id: 'restaurants', label: 'Restaurants' },
  { id: 'reservations', label: 'Reservations' },
];

export function AdminDashboardPage() {
  const {
    dataVersion,
    updateListingStatus,
    updateRestaurantStatus,
    reviewSafetyReport,
    showToast,
  } = useApp();
  const nowMs = useNow(15000);
  const [tab, setTab] = useState('overview');

  // Moderation confirmation modal state
  const [modModal, setModModal] = useState(null);
  const [modNote, setModNote] = useState('');

  const metrics = useMemo(() => adminService.getDashboardMetrics(nowMs), [dataVersion, nowMs]);
  const restaurants = useMemo(() => adminService.getRestaurants(nowMs), [dataVersion, nowMs]);
  const listings = useMemo(
    () => listingService.getAllListings({ preserveStatusMix: true }, nowMs),
    [dataVersion, nowMs],
  );
  const reports = useMemo(() => adminService.getSafetyReports(nowMs), [dataVersion, nowMs]);
  const reservations = useMemo(() => reservationService.getAllReservations(nowMs), [dataVersion, nowMs]);
  const activityLog = useMemo(() => adminService.getActivityLog(nowMs), [dataVersion, nowMs]);

  const handleConfirmModeration = (e) => {
    e.preventDefault();
    if (!modModal) return;

    try {
      if (modModal.kind === 'listing') {
        updateListingStatus(modModal.id, modModal.nextStatus, modNote.trim() || modModal.defaultNote);
        showToast({
          title: `Listing ${modModal.nextStatus}`,
          description: modModal.title,
          tone: modModal.nextStatus === 'suspended' ? 'warning' : 'success',
        });
      } else if (modModal.kind === 'restaurant') {
        updateRestaurantStatus(
          modModal.id,
          modModal.nextStatus,
          modNote.trim() || modModal.defaultNote,
        );
        showToast({
          title: `Partner ${modModal.nextStatus}`,
          description: modModal.title,
          tone: modModal.nextStatus === 'suspended' ? 'warning' : 'success',
        });
      } else if (modModal.kind === 'report') {
        reviewSafetyReport(modModal.id, {
          status: modModal.nextStatus,
          adminNote: modNote.trim() || modModal.defaultNote,
          suspendListing: Boolean(modModal.suspendListing),
        });
        showToast({
          title: `Report marked ${modModal.nextStatus}`,
          description: modModal.suspendListing
            ? 'Linked listing was also suspended.'
            : 'Safety queue updated.',
          tone: modModal.suspendListing ? 'warning' : 'success',
        });
      }
      setModModal(null);
      setModNote('');
    } catch (err) {
      showToast({ title: 'Action failed', description: err.message, tone: 'danger' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-black text-lc-ink flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-lc-orange" aria-hidden="true" />
              Platform Admin &amp; Safety Ops
            </h1>
            <Badge tone="orange">Demo Metrics</Badge>
          </div>
          <p className="text-sm text-lc-muted mt-0.5">
            Monitor marketplace sell-through, partner compliance, and safety report escalations.
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium border cursor-pointer ${
              tab === t.id
                ? 'bg-lc-orange text-white border-lc-orange font-bold shadow-[0_6px_14px_rgba(252,128,25,0.22)]'
                : 'bg-white text-lc-ink border-[rgba(37,37,37,0.1)] hover:bg-lc-orange-soft/50'
            }`}
          >
            {t.label}
            {t.id === 'reports' && metrics.openReports > 0 ? ` (${metrics.openReports})` : ''}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lc-card p-4">
              <div className="flex justify-between items-center text-xs text-lc-muted">
                <span>Active kitchens</span>
                <Store className="w-4 h-4 text-lc-orange" aria-hidden="true" />
              </div>
              <p className="text-2xl font-black text-lc-ink mt-2 tabular-nums">
                {metrics.activeRestaurants}/{metrics.totalRestaurants}
              </p>
              <p className="text-[11px] text-lc-muted mt-0.5">Approved in campus pilot</p>
            </div>

            <div className="lc-card p-4">
              <div className="flex justify-between items-center text-xs text-lc-muted">
                <span>Active listings</span>
                <Package className="w-4 h-4 text-lc-orange" aria-hidden="true" />
              </div>
              <p className="text-2xl font-black text-lc-ink mt-2 tabular-nums">
                {metrics.activeListings}
              </p>
              <p className="text-[11px] text-lc-muted mt-0.5">{metrics.totalListings} total seeded</p>
            </div>

            <div className="lc-card p-4">
              <div className="flex justify-between items-center text-xs text-lc-muted">
                <span>Listed portions</span>
                <ClipboardList className="w-4 h-4 text-lc-orange" aria-hidden="true" />
              </div>
              <p className="text-2xl font-black text-lc-ink mt-2 tabular-nums">
                {metrics.totalPortionsListed}
              </p>
              <p className="text-[11px] text-lc-muted mt-0.5">
                {metrics.availablePortions} open · {metrics.reservedPortions} reserved
              </p>
            </div>

            <div className="lc-card p-4">
              <div className="flex justify-between items-center text-xs text-lc-muted">
                <span>Sell-through rate</span>
                <TrendingUp className="w-4 h-4 text-lc-success" aria-hidden="true" />
              </div>
              <p className="text-2xl font-black text-lc-success mt-2 tabular-nums">
                {metrics.sellThroughRate}%
              </p>
              <p className="text-[11px] text-lc-muted mt-0.5">
                {metrics.totalReservations} active/done orders
              </p>
            </div>

            <div className="lc-card p-4 col-span-2 lg:col-span-1">
              <div className="flex justify-between items-center text-xs text-lc-muted">
                <span>Safety reports</span>
                <AlertTriangle className="w-4 h-4 text-lc-danger" aria-hidden="true" />
              </div>
              <p className="text-2xl font-black text-lc-danger mt-2 tabular-nums">
                {metrics.openReports}
              </p>
              <p className="text-[11px] text-lc-muted mt-0.5">Open / under review</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Seeded Data Chart */}
            <div className="lg:col-span-7 lc-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-lc-ink">
                    Portions by partner restaurant (Demo)
                  </h2>
                  <p className="text-xs text-lc-muted">
                    Computed directly from current local repository inventory
                  </p>
                </div>
                <Badge tone="muted">Live state</Badge>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.restaurantPortionsChart}
                    margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(37,37,37,0.08)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#252525' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#777777' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '14px',
                        border: '1px solid rgba(37,37,37,0.08)',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="HandedOver" name="Handed over" stackId="a" fill="#16834A" />
                    <Bar dataKey="Reserved" name="Reserved" stackId="a" fill="#FC8019" />
                    <Bar
                      dataKey="Available"
                      name="Available"
                      stackId="a"
                      fill="#FFD4AE"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Activity Feed */}
            <div className="lg:col-span-5 lc-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-lc-ink flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-lc-orange" aria-hidden="true" />
                  Recent marketplace activity
                </h2>
              </div>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {activityLog.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)] text-xs"
                  >
                    <p className="text-lc-ink leading-snug">{act.message}</p>
                    <p className="text-[11px] text-lc-muted mt-1">
                      {formatDateTimeShort(act.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SAFETY REPORTS TAB */}
      {tab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="lc-card p-8 text-center text-sm text-lc-muted">
              No safety reports in queue.
            </div>
          ) : (
            reports.map((rep) => (
              <article key={rep.id} className="lc-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          rep.status === 'open'
                            ? 'danger'
                            : rep.status === 'under_review'
                              ? 'warning'
                              : rep.status === 'resolved'
                                ? 'success'
                                : 'muted'
                        }
                      >
                        {rep.status.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs font-mono text-lc-muted">{rep.id}</span>
                      <span className="text-xs text-lc-muted">
                        · Reported {formatDateTimeShort(rep.createdAt)}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-lc-ink mt-1.5">
                      {rep.reason} — {rep.listing?.title || 'Listing'}
                    </h2>
                    <p className="text-xs text-lc-muted">
                      Partner: {rep.restaurant?.name || 'Unknown'} · Reporter: {rep.reporterName}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {rep.status === 'open' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          reviewSafetyReport(rep.id, {
                            status: 'under_review',
                            adminNote: 'Picked up by safety operations',
                          });
                          showToast({
                            title: 'Report marked under review',
                            description: rep.id,
                            tone: 'info',
                          });
                        }}
                      >
                        Mark Under Review
                      </Button>
                    )}

                    {(rep.status === 'open' || rep.status === 'under_review') && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setModNote('');
                            setModModal({
                              kind: 'report',
                              id: rep.id,
                              nextStatus: 'resolved',
                              suspendListing: false,
                              title: `Resolve ${rep.id}`,
                              subtitle: 'Confirm partner follow-up and close this safety report.',
                              defaultNote: 'Reviewed and confirmed corrective action with partner.',
                            });
                          }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark Reviewed
                        </Button>

                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setModNote('');
                            setModModal({
                              kind: 'report',
                              id: rep.id,
                              nextStatus: 'resolved',
                              suspendListing: true,
                              title: `Resolve & suspend listing`,
                              subtitle: `Suspends "${rep.listing?.title || 'listing'}" immediately from student discovery.`,
                              defaultNote: `Suspended due to ${rep.reason}`,
                            });
                          }}
                        >
                          Resolve &amp; Suspend Listing
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm text-lc-ink/85 p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)]">
                  {rep.description}
                </p>

                {rep.adminNote && (
                  <p className="text-xs text-lc-muted">
                    <strong>Admin note:</strong> {rep.adminNote}
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* LISTINGS MODERATION TAB */}
      {tab === 'listings' && (
        <div className="lc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-lc-bg border-b border-[rgba(37,37,37,0.08)] text-xs uppercase text-lc-muted">
                <tr>
                  <th className="py-3 px-4">Dish / Box</th>
                  <th className="py-3 px-4">Partner</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(37,37,37,0.06)]">
                {listings.map((item) => {
                  const tag = getListingStatusTag(item, nowMs);
                  return (
                    <tr key={item.id} className="hover:bg-lc-bg/60">
                      <td className="py-3 px-4">
                        <p className="font-bold text-lc-ink">{item.title}</p>
                        <p className="text-xs text-lc-muted">{item.category}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-lc-ink">{item.restaurant?.name}</td>
                      <td className="py-3 px-4 text-xs font-bold">
                        {formatINR(item.lastCallPrice)}{' '}
                        <span className="font-normal text-lc-muted line-through">
                          {formatINR(item.originalPrice)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-lc-muted">
                        {item.remainingPortions}/{item.quantityAvailable} open
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={tag.tone}>{tag.label}</Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {item.effectiveStatus !== 'suspended' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setModNote('');
                              setModModal({
                                kind: 'listing',
                                id: item.id,
                                nextStatus: 'suspended',
                                title: `Suspend "${item.title}"`,
                                subtitle: 'Hides listing immediately from student discovery.',
                                defaultNote: 'Suspended by admin during compliance check',
                              });
                            }}
                          >
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              updateListingStatus(item.id, 'active', 'Restored by admin');
                              showToast({
                                title: 'Listing reinstated',
                                description: item.title,
                                tone: 'success',
                              });
                            }}
                          >
                            Reinstate
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RESTAURANTS TAB */}
      {tab === 'restaurants' && (
        <div className="grid sm:grid-cols-2 gap-4">
          {restaurants.map((rest) => (
            <article key={rest.id} className="lc-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-lc-ink">{rest.name}</h2>
                  <p className="text-xs text-lc-muted">
                    {rest.campusArea} · {rest.distanceKm} km · Closes {rest.closingTime}
                  </p>
                </div>
                <Badge tone={rest.status === 'approved' ? 'success' : 'danger'}>
                  {rest.status}
                </Badge>
              </div>
              <p className="text-xs text-lc-ink/80">
                {rest.activeListings} active listing(s) · {rest.totalListings} total
              </p>
              {rest.moderationReason && (
                <p className="text-xs text-lc-danger italic">Reason: {rest.moderationReason}</p>
              )}
              <div className="pt-2 flex justify-end">
                {rest.status === 'approved' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setModNote('');
                      setModModal({
                        kind: 'restaurant',
                        id: rest.id,
                        nextStatus: 'suspended',
                        title: `Suspend ${rest.name}`,
                        subtitle: 'Prevents new reservations and listings for this partner.',
                        defaultNote: 'Temporary food-safety compliance review',
                      });
                    }}
                  >
                    Suspend partner
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      updateRestaurantStatus(rest.id, 'approved', 'Re-approved after review');
                      showToast({
                        title: 'Partner approved',
                        description: rest.name,
                        tone: 'success',
                      });
                    }}
                  >
                    Approve partner
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* RESERVATIONS TABLE TAB */}
      {tab === 'reservations' && (
        <div className="lc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-lc-bg border-b border-[rgba(37,37,37,0.08)] text-xs uppercase text-lc-muted">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Listing &amp; Partner</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(37,37,37,0.06)]">
                {reservations.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-lc-orange-dark">
                      {order.pickupCode}
                    </td>
                    <td className="py-3 px-4 text-xs">{order.studentName}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-bold text-lc-ink">
                        {order.quantity} × {order.listing?.title}
                      </span>
                      <span className="block text-lc-muted">{order.restaurant?.name}</span>
                    </td>
                    <td className="py-3 px-4 text-xs font-bold">{formatINR(order.totalPrice)}</td>
                    <td className="py-3 px-4">
                      <Badge
                        tone={
                          order.status === 'picked_up'
                            ? 'success'
                            : order.status === 'reserved'
                              ? 'orange'
                              : 'muted'
                        }
                      >
                        {order.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <Modal
        open={Boolean(modModal)}
        onClose={() => setModModal(null)}
        title={modModal?.title || 'Confirm moderation action'}
        subtitle={modModal?.subtitle}
      >
        {modModal && (
          <form onSubmit={handleConfirmModeration} className="space-y-4">
            <div>
              <label htmlFor="admin-mod-note" className="block text-sm font-medium mb-1.5">
                Audit / moderation reason
              </label>
              <textarea
                id="admin-mod-note"
                rows={3}
                value={modNote}
                onChange={(e) => setModNote(e.target.value)}
                placeholder={modModal.defaultNote}
                className="w-full p-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setModModal(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={modModal.suspendListing || modModal.nextStatus === 'suspended' ? 'danger' : 'primary'}
              >
                Confirm action
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
