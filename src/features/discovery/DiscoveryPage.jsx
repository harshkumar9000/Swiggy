import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Clock,
  Flame,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { listingService } from '../../services/listingService';
import { useApp } from '../../store/AppContext';
import { useNow } from '../../hooks/useNow';
import { Chip } from '../../components/ui/Chip';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { Button } from '../../components/ui/Button';
import { SurplusCard } from '../../components/food/SurplusCard';
import { ReserveModal } from '../../components/food/ReserveModal';
import { EmptyState } from '../../components/feedback/EmptyState';

const CATEGORY_CHIPS = ['All', 'Veg', 'Non-veg', 'Snacks', 'Meals', 'Bakery', 'Beverages'];

const BUDGET_OPTIONS = [
  { label: 'Any budget', value: '' },
  { label: 'Under ₹60', value: '60' },
  { label: 'Under ₹90', value: '90' },
  { label: 'Under ₹120', value: '120' },
];

const DISTANCE_OPTIONS = [
  { label: 'Any distance', value: '' },
  { label: 'Within 0.5 km', value: '0.5' },
  { label: 'Within 1.0 km', value: '1.0' },
  { label: 'Within 1.5 km', value: '1.5' },
];

const DEADLINE_OPTIONS = [
  { label: 'Any pickup time', value: '' },
  { label: 'Ending in 45 min', value: '45' },
  { label: 'Ending in 90 min', value: '90' },
];

const SORT_OPTIONS = [
  { label: 'Pickup deadline (soonest)', value: 'pickup_deadline' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Distance: Nearest', value: 'distance_asc' },
  { label: 'Biggest discount', value: 'discount_desc' },
  { label: 'Newest listed', value: 'newest' },
];

export function DiscoveryPage() {
  const { studentProfile, dataVersion } = useApp();
  const nowMs = useNow(15000);
  const gridRef = useRef(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDistanceKm, setMaxDistanceKm] = useState('');
  const [maxMinutesToEnd, setMaxMinutesToEnd] = useState('');
  const [sortBy, setSortBy] = useState('pickup_deadline');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [reserveTarget, setReserveTarget] = useState(null);

  const campusArea = studentProfile?.campusArea || 'Demo Campus (All)';

  const allCampusListings = useMemo(() => {
    return listingService.getActiveListings({ campusArea }, nowMs);
  }, [campusArea, dataVersion, nowMs]);

  const endingSoonListings = useMemo(() => {
    return allCampusListings
      .filter((item) => item.effectiveStatus === 'active' && item.remainingPortions > 0)
      .sort((a, b) => a.remainingMs - b.remainingMs)
      .slice(0, 5);
  }, [allCampusListings]);

  const filteredListings = useMemo(() => {
    return listingService.getActiveListings(
      {
        campusArea,
        search,
        category,
        maxPrice,
        maxDistanceKm,
        maxMinutesToEnd,
        sortBy,
        onlyAvailable,
      },
      nowMs,
    );
  }, [
    campusArea,
    search,
    category,
    maxPrice,
    maxDistanceKm,
    maxMinutesToEnd,
    sortBy,
    onlyAvailable,
    dataVersion,
    nowMs,
  ]);

  const heroStats = useMemo(() => {
    const active = allCampusListings.filter(
      (i) => i.effectiveStatus === 'active' && i.remainingPortions > 0,
    );
    const portionsLeft = active.reduce((sum, i) => sum + i.remainingPortions, 0);
    const partnerIds = new Set(active.map((i) => i.restaurantId));
    return {
      activeCount: active.length,
      portionsLeft,
      partnerCount: partnerIds.size,
    };
  }, [allCampusListings]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      category !== 'All' ||
      maxPrice ||
      maxDistanceKm ||
      maxMinutesToEnd ||
      onlyAvailable,
  );

  const handleClearFilters = () => {
    setSearch('');
    setCategory('All');
    setMaxPrice('');
    setMaxDistanceKm('');
    setMaxMinutesToEnd('');
    setSortBy('pickup_deadline');
    setOnlyAvailable(false);
  };

  const scrollToListings = () => {
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <section className="relative rounded-[28px] overflow-hidden lc-hero-glow border border-[rgba(252,128,25,0.18)] shadow-[0_16px_44px_rgba(252,128,25,0.08)] p-5 sm:p-8 lg:p-10">
        <div className="grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-[#ffd4ae] text-xs font-bold text-lc-orange-dark shadow-sm">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{campusArea} · Evening Surplus Marketplace</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-black tracking-tight text-lc-ink leading-[1.12]">
              Good food. Better prices.{' '}
              <span className="text-lc-orange-dark">Before closing.</span>
            </h1>

            <p className="text-base sm:text-lg text-lc-ink/80 max-w-xl leading-relaxed">
              Claim restaurant-confirmed end-of-day offers around your campus.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={scrollToListings}>
                Explore LastCall
              </Button>
              <Link
                to="/reservations"
                className="inline-flex items-center justify-center h-12 px-5 rounded-2xl text-[15px] font-medium bg-white/90 hover:bg-white text-lc-ink border border-[rgba(37,37,37,0.12)] transition-colors"
              >
                My Reservations
              </Link>
            </div>

            <p className="text-xs text-lc-muted pt-1">
              Trust note: Pickup windows and food details are provided by participating restaurants.
            </p>
          </div>

          {/* Selective Liquid-Glass Summary Widget */}
          <div className="lg:col-span-5">
            <GlassPanel strong className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-lc-orange-dark">
                  Live Tonight (Demo)
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-lc-success">
                  <span className="w-2 h-2 rounded-full bg-lc-success animate-pulse" />
                  Pickup open
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-white/85 border border-white">
                  <p className="text-2xl font-black text-lc-ink tabular-nums">
                    {heroStats.activeCount}
                  </p>
                  <p className="text-[11px] text-lc-muted mt-0.5 leading-tight">Active offers</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/85 border border-white">
                  <p className="text-2xl font-black text-lc-orange-dark tabular-nums">
                    {heroStats.portionsLeft}
                  </p>
                  <p className="text-[11px] text-lc-muted mt-0.5 leading-tight">Portions left</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/85 border border-white">
                  <p className="text-2xl font-black text-lc-ink tabular-nums">
                    {heroStats.partnerCount}
                  </p>
                  <p className="text-[11px] text-lc-muted mt-0.5 leading-tight">Kitchens</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs text-lc-muted border-t border-[rgba(37,37,37,0.08)]">
                <span className="inline-flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-lc-orange" aria-hidden="true" />
                  Pickup-only campus pilot
                </span>
                <span className="font-bold text-lc-success">₹0 pickup fee</span>
              </div>
            </GlassPanel>
          </div>
        </div>
      </section>

      {/* Search & Category / Filter Bar */}
      <section aria-label="Search and filter offers" className="space-y-4">
        <GlassPanel strong className="p-4 space-y-3.5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-lc-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="discovery-search" className="sr-only">
                Search dish, restaurant or cuisine
              </label>
              <input
                id="discovery-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search paneer bowl, dosa, biryani, bakery, restaurant..."
                className="w-full h-11 pl-10 pr-9 rounded-xl bg-white border border-[rgba(37,37,37,0.12)] text-sm text-lc-ink placeholder:text-lc-muted"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-lc-muted hover:text-lc-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                aria-label="Filter by budget"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="h-11 px-3 rounded-xl bg-white border border-[rgba(37,37,37,0.12)] text-xs sm:text-sm text-lc-ink cursor-pointer"
              >
                {BUDGET_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by distance"
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(e.target.value)}
                className="h-11 px-3 rounded-xl bg-white border border-[rgba(37,37,37,0.12)] text-xs sm:text-sm text-lc-ink cursor-pointer"
              >
                {DISTANCE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by pickup deadline"
                value={maxMinutesToEnd}
                onChange={(e) => setMaxMinutesToEnd(e.target.value)}
                className="h-11 px-3 rounded-xl bg-white border border-[rgba(37,37,37,0.12)] text-xs sm:text-sm text-lc-ink cursor-pointer"
              >
                {DEADLINE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort listings"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-11 px-3 rounded-xl bg-white border border-[rgba(37,37,37,0.12)] text-xs sm:text-sm font-medium text-lc-ink cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto lc-scrollbar-hide pb-0.5 max-w-full">
              {CATEGORY_CHIPS.map((cat) => (
                <Chip key={cat} active={category === cat} onClick={() => setCategory(cat)}>
                  {cat}
                </Chip>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyAvailable((v) => !v)}
                aria-pressed={onlyAvailable}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  onlyAvailable
                    ? 'bg-lc-ink text-white border-lc-ink'
                    : 'bg-white text-lc-ink border-[rgba(37,37,37,0.12)] hover:bg-black/5'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                Available only
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold text-lc-orange-dark hover:bg-lc-orange-soft cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </GlassPanel>
      </section>

      {/* Featured "Ending soon" Horizontal Rail */}
      {!hasActiveFilters && endingSoonListings.length > 0 && (
        <section aria-labelledby="ending-soon-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-lc-orange-soft text-lc-orange-dark flex items-center justify-center">
                <Flame className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="ending-soon-heading" className="text-lg font-bold text-lc-ink">
                  Ending soon near you
                </h2>
                <p className="text-xs text-lc-muted">
                  Pickup windows closing shortly — reserve before cutoff
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-lc-muted">
              <Clock className="w-3.5 h-3.5 text-lc-orange" aria-hidden="true" />
              Live countdown
            </span>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 snap-x lc-scrollbar-hide">
            {endingSoonListings.map((item) => (
              <SurplusCard
                key={`rail-${item.id}`}
                listing={item}
                compact
                onQuickReserve={setReserveTarget}
              />
            ))}
          </div>
        </section>
      )}

      {/* Main Listing Grid */}
      <section ref={gridRef} aria-labelledby="all-offers-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="all-offers-heading" className="text-xl font-black text-lc-ink">
              {hasActiveFilters ? 'Filtered campus offers' : 'All evening offers'}
            </h2>
            <p className="text-xs text-lc-muted mt-0.5">
              Showing {filteredListings.length} listing{filteredListings.length === 1 ? '' : 's'} ·
              Sorted by {SORT_OPTIONS.find((s) => s.value === sortBy)?.label.toLowerCase()}
            </p>
          </div>
        </div>

        {filteredListings.length === 0 ? (
          <EmptyState
            title="No offers match your filters"
            description="Try expanding your budget or pickup window, or switch back to all campus zones."
            actionLabel="Reset all filters"
            onAction={handleClearFilters}
          />
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {filteredListings.map((item) => (
              <SurplusCard
                key={item.id}
                listing={item}
                onQuickReserve={setReserveTarget}
              />
            ))}
          </motion.div>
        )}
      </section>

      <ReserveModal
        open={Boolean(reserveTarget)}
        onClose={() => setReserveTarget(null)}
        listing={reserveTarget}
      />
    </div>
  );
}
