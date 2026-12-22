import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { listingService } from '../../services/listingService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { SurplusCard } from '../../components/food/SurplusCard';
import { ReserveModal } from '../../components/food/ReserveModal';
import { EmptyState } from '../../components/feedback/EmptyState';

export function SavedPage() {
  const navigate = useNavigate();
  const { savedListingIds, dataVersion } = useApp();
  const nowMs = useNow(15000);
  const [reserveTarget, setReserveTarget] = useState(null);

  const savedListings = useMemo(() => {
    if (savedListingIds.length === 0) return [];
    return listingService.getActiveListings({ savedIds: savedListingIds }, nowMs);
  }, [savedListingIds, dataVersion, nowMs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-lc-ink flex items-center gap-2">
            <Heart className="w-6 h-6 text-lc-orange fill-lc-orange-soft" aria-hidden="true" />
            Saved Offers
          </h1>
          <p className="text-sm text-lc-muted mt-0.5">
            Quickly revisit dishes and bakeries you favourited around campus.
          </p>
        </div>
        <Link
          to="/"
          className="text-sm font-bold text-lc-orange-dark hover:underline"
        >
          Browse all offers
        </Link>
      </div>

      {savedListings.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved offers yet"
          description="Tap the heart icon on any LastCall card to save it here before closing time."
          actionLabel="Explore campus offers"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedListings.map((item) => (
            <SurplusCard
              key={item.id}
              listing={item}
              onQuickReserve={setReserveTarget}
            />
          ))}
        </div>
      )}

      <ReserveModal
        open={Boolean(reserveTarget)}
        onClose={() => setReserveTarget(null)}
        listing={reserveTarget}
      />
    </div>
  );
}
