import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { DiscoveryPage } from '../features/discovery/DiscoveryPage';
import { SavedPage } from '../features/discovery/SavedPage';
import { ListingDetailPage } from '../features/listing-detail/ListingDetailPage';
import { ReservationsPage } from '../features/reservations/ReservationsPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { EmptyState } from '../components/feedback/EmptyState';
import { SkeletonCard } from '../components/feedback/SkeletonCard';

const PartnerOverviewPage = lazy(() =>
  import('../features/partner-dashboard/PartnerOverviewPage').then((m) => ({
    default: m.PartnerOverviewPage,
  })),
);
const CreateListingPage = lazy(() =>
  import('../features/partner-dashboard/CreateListingPage').then((m) => ({
    default: m.CreateListingPage,
  })),
);
const PartnerInventoryPage = lazy(() =>
  import('../features/partner-dashboard/PartnerInventoryPage').then((m) => ({
    default: m.PartnerInventoryPage,
  })),
);
const PartnerOrdersPage = lazy(() =>
  import('../features/partner-dashboard/PartnerOrdersPage').then((m) => ({
    default: m.PartnerOrdersPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('../features/admin-dashboard/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);

function RouteLoader() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 py-4">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="py-10 text-center space-y-4">
      <EmptyState
        title="Page not found"
        description="That LastCall route doesn't exist. Jump back to campus offers."
      />
      <Link to="/" className="inline-block text-sm font-bold text-lc-orange-dark hover:underline">
        Return to Discovery
      </Link>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route element={<AppShell />}>
            {/* Student Routes */}
            <Route path="/" element={<DiscoveryPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/listing/:id" element={<ListingDetailPage />} />
            <Route path="/reservations" element={<ReservationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Restaurant Partner Routes */}
            <Route path="/partner" element={<PartnerOverviewPage />} />
            <Route path="/partner/listings/new" element={<CreateListingPage />} />
            <Route path="/partner/listings" element={<PartnerInventoryPage />} />
            <Route path="/partner/orders" element={<PartnerOrdersPage />} />

            {/* Admin Route */}
            <Route path="/admin" element={<AdminDashboardPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
