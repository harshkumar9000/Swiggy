import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Bookmark,
  ClipboardList,
  Compass,
  LayoutDashboard,
  Package,
  PlusCircle,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';

export function BottomNav() {
  const { role } = useApp();
  const location = useLocation();

  const effectiveRole = location.pathname.startsWith('/partner')
    ? 'partner'
    : location.pathname.startsWith('/admin')
      ? 'admin'
      : role;

  const items =
    effectiveRole === 'partner'
      ? [
          { to: '/partner', label: 'Overview', icon: LayoutDashboard, end: true },
          { to: '/partner/listings/new', label: 'Create', icon: PlusCircle },
          { to: '/partner/listings', label: 'Inventory', icon: Package },
          { to: '/partner/orders', label: 'Orders', icon: ClipboardList },
        ]
      : effectiveRole === 'admin'
        ? [
            { to: '/admin', label: 'Admin Ops', icon: ShieldCheck, end: true },
            { to: '/', label: 'Student View', icon: Compass, end: true },
            { to: '/partner', label: 'Partner View', icon: Package, end: true },
          ]
        : [
            { to: '/', label: 'Discover', icon: Compass, end: true },
            { to: '/reservations', label: 'Orders', icon: ClipboardList },
            { to: '/saved', label: 'Saved', icon: Bookmark },
            { to: '/profile', label: 'Profile', icon: User },
          ];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 lc-glass-strong border-t border-[rgba(37,37,37,0.08)] px-2 py-1.5"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition-colors ${
                  isActive ? 'text-lc-orange-dark font-bold' : 'text-lc-muted'
                }`
              }
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
