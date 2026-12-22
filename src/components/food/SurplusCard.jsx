import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, MapPin, PackageCheck, ArrowRight } from 'lucide-react';
import { FoodImage } from './FoodImage';
import { DietaryMarker } from '../ui/DietaryMarker';
import { Badge } from '../ui/Badge';
import { CountdownText } from './CountdownText';
import { formatINR } from '../../utils/currency';
import { formatTimeWindow } from '../../utils/time';
import { getListingStatusTag } from '../../utils/availability';
import { useNow } from '../../hooks/useNow';
import { useApp } from '../../store/AppContext';

export function SurplusCard({ listing, onQuickReserve, compact = false }) {
  const nowMs = useNow(15000);
  const { savedListingIds, toggleSavedListing } = useApp();
  const isSaved = savedListingIds.includes(listing.id);
  const statusTag = getListingStatusTag(listing, nowMs);
  const isAvailable =
    statusTag.key !== 'sold_out' &&
    statusTag.key !== 'expired' &&
    statusTag.key !== 'paused' &&
    statusTag.key !== 'cancelled' &&
    statusTag.key !== 'suspended';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={isAvailable ? { y: -4 } : undefined}
      transition={{ duration: 0.2 }}
      className={`group lc-card overflow-hidden flex flex-col ${
        !isAvailable ? 'opacity-80' : ''
      } ${compact ? 'min-w-[272px] sm:min-w-[292px] snap-start' : ''}`}
    >
      <div className="relative">
        <Link to={`/listing/${listing.id}`} className="block focus:outline-none">
          <FoodImage
            src={listing.imageUrl}
            alt={`${listing.title} from ${listing.restaurant?.name || 'campus restaurant'}`}
            aspectClass={compact ? 'aspect-[16/9]' : 'aspect-[16/10]'}
          >
            <div
              className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 via-black/15 to-transparent pointer-events-none"
              aria-hidden="true"
            />
          </FoodImage>
        </Link>

        {/* Top-left status badge */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          <Badge tone={statusTag.tone} className="shadow-sm">
            {statusTag.label}
          </Badge>
        </div>

        {/* Top-right save button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSavedListing(listing.id);
          }}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer lc-glass ${
            isSaved ? 'text-lc-danger bg-white/95' : 'text-lc-ink hover:text-lc-orange'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        {/* Bottom-left discount tag only when mathematically valid */}
        {listing.discountPercent && isAvailable && (
          <div className="absolute bottom-2.5 left-3 pointer-events-none">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-lc-orange text-white shadow-sm">
              {listing.discountPercent}% OFF
            </span>
          </div>
        )}

        {/* Bottom-right category pill */}
        <div className="absolute bottom-2.5 right-3 pointer-events-none">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/55 text-white backdrop-blur-sm">
            {listing.category}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-lc-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-lc-ink/85 truncate">
            <DietaryMarker type={listing.dietaryType} />
            <span className="truncate">{listing.restaurant?.name}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[11px]">
            <MapPin className="w-3 h-3 text-lc-orange" aria-hidden="true" />
            {listing.restaurant?.distanceKm} km
          </span>
        </div>

        <Link to={`/listing/${listing.id}`} className="mt-1.5 block">
          <h3 className="text-base font-bold text-lc-ink group-hover:text-lc-orange-dark transition-colors line-clamp-1">
            {listing.title}
          </h3>
        </Link>

        <p className="text-xs text-lc-muted mt-0.5 line-clamp-1">
          {listing.cuisine} · {listing.restaurant?.campusArea}
        </p>

        <div className="mt-3 pt-2.5 border-t border-[rgba(37,37,37,0.07)] space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-lc-muted">
              Pickup:{' '}
              <strong className="text-lc-ink font-medium">
                {formatTimeWindow(listing.pickupStart, listing.pickupEnd)}
              </strong>
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <CountdownText pickupEnd={listing.pickupEnd} />
            <span className="inline-flex items-center gap-1 text-lc-muted font-medium">
              <PackageCheck className="w-3.5 h-3.5 text-lc-orange" aria-hidden="true" />
              {listing.remainingPortions} left
            </span>
          </div>
        </div>

        <div className="mt-auto pt-3.5 flex items-end justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-lc-ink">
                {formatINR(listing.lastCallPrice)}
              </span>
              {listing.originalPrice > listing.lastCallPrice && (
                <span
                  className="text-xs text-lc-muted line-through"
                  title="Reference restaurant menu price"
                >
                  {formatINR(listing.originalPrice)}
                </span>
              )}
            </div>
            <span className="block text-[10px] text-lc-muted">
              Ref. menu {formatINR(listing.originalPrice)} · ₹0 pickup fee
            </span>
          </div>

          {isAvailable && onQuickReserve ? (
            <button
              type="button"
              onClick={() => onQuickReserve(listing)}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-lc-orange hover:bg-lc-orange-dark text-white transition-colors shadow-[0_6px_14px_rgba(252,128,25,0.24)] cursor-pointer shrink-0"
            >
              Reserve
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <Link
              to={`/listing/${listing.id}`}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#F3F2EF] hover:bg-[#e7e5e0] text-lc-ink transition-colors shrink-0"
            >
              {isAvailable ? 'View' : statusTag.label}
            </Link>
          )}
        </div>
      </div>
    </motion.article>
  );
}
