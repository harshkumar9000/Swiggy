import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, PlusCircle, Store } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Badge } from '../ui/Badge';

export function PartnerHeaderBar({ title, subtitle }) {
  const { restaurants, activePartnerRestaurantId, setActivePartnerRestaurantId } = useApp();
  const activeRestaurant =
    restaurants.find((r) => r.id === activePartnerRestaurantId) || restaurants[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-black text-lc-ink">{title}</h1>
            {activeRestaurant && (
              <Badge tone={activeRestaurant.status === 'approved' ? 'success' : 'danger'}>
                {activeRestaurant.status === 'approved' ? 'Approved partner' : 'Suspended'}
              </Badge>
            )}
          </div>
          {subtitle && <p className="text-sm text-lc-muted mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Store
              className="w-4 h-4 text-lc-orange absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="partner-restaurant-switch" className="sr-only">
              Select demo partner restaurant
            </label>
            <select
              id="partner-restaurant-switch"
              value={activePartnerRestaurantId}
              onChange={(e) => setActivePartnerRestaurantId(e.target.value)}
              className="h-10 pl-9 pr-4 rounded-xl bg-white border border-[rgba(37,37,37,0.14)] text-sm font-medium text-lc-ink cursor-pointer"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.campusArea})
                </option>
              ))}
            </select>
          </div>

          <Link
            to="/partner/listings/new"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-bold bg-lc-orange hover:bg-lc-orange-dark text-white transition-colors shadow-[0_6px_16px_rgba(252,128,25,0.26)]"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            List today&apos;s surplus
          </Link>
        </div>
      </div>

      {activeRestaurant && activeRestaurant.status !== 'approved' && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FDECEB] border border-[#f5c0bc] flex items-start gap-2.5 text-xs text-lc-danger"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Account suspended in demo moderation:</strong>{' '}
            {activeRestaurant.moderationReason || 'Contact platform admin to reinstate.'} New
            listings cannot be published while suspended.
          </span>
        </div>
      )}
    </div>
  );
}
