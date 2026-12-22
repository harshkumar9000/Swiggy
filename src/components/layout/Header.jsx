import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  ClipboardList,
  Compass,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Store,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../store/AppContext';
import { CAMPUS_AREAS } from '../../data/mockRestaurants';
import { reservationService } from '../../services/reservationService';
import { adminService } from '../../services/adminService';

const ROLES = [
  { id: 'student', label: 'Student', home: '/', icon: User },
  { id: 'partner', label: 'Partner', home: '/partner', icon: Store },
  { id: 'admin', label: 'Admin', home: '/admin', icon: ShieldCheck },
];

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    role,
    setActiveRole,
    studentProfile,
    setSelectedCampusArea,
    savedListingIds,
    activePartnerRestaurantId,
    resetDemoData,
    dataVersion,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const badges = useMemo(() => {
    const studentReservations = reservationService
      .getReservationsForStudent(studentProfile?.id || 'student_001')
      .filter((r) => r.status === 'reserved').length;
    const partnerPending = reservationService
      .getReservationsForRestaurant(activePartnerRestaurantId)
      .filter((r) => r.status === 'reserved').length;
    const openReports = adminService.getDashboardMetrics().openReports;
    return {
      studentReservations,
      saved: savedListingIds.length,
      partnerPending,
      openReports,
    };
  }, [dataVersion, studentProfile?.id, savedListingIds.length, activePartnerRestaurantId]);

  const effectiveRole = location.pathname.startsWith('/partner')
    ? 'partner'
    : location.pathname.startsWith('/admin')
      ? 'admin'
      : role;

  const navItems = useMemo(() => {
    if (effectiveRole === 'partner') {
      return [
        { to: '/partner', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/partner/listings/new', label: 'Create Listing', icon: PlusCircle },
        { to: '/partner/listings', label: 'Inventory', icon: Package },
        {
          to: '/partner/orders',
          label: 'Orders',
          icon: ClipboardList,
          badge: badges.partnerPending,
        },
      ];
    }
    if (effectiveRole === 'admin') {
      return [
        {
          to: '/admin',
          label: 'Moderation & Ops',
          icon: ShieldCheck,
          badge: badges.openReports,
          end: true,
        },
      ];
    }
    return [
      { to: '/', label: 'Discover', icon: Compass, end: true },
      {
        to: '/reservations',
        label: 'Reservations',
        icon: ClipboardList,
        badge: badges.studentReservations,
      },
      { to: '/saved', label: 'Saved', icon: Bookmark, badge: badges.saved },
      { to: '/profile', label: 'Profile', icon: User },
    ];
  }, [effectiveRole, badges]);

  const handleRoleSwitch = (targetRole) => {
    setActiveRole(targetRole.id);
    setMobileMenuOpen(false);
    navigate(targetRole.home);
  };

  return (
    <header className="sticky top-0 z-40 lc-glass-strong border-b border-[rgba(37,37,37,0.08)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand + Campus Selector */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={ROLES.find((r) => r.id === effectiveRole)?.home || '/'}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-lc-orange to-lc-orange-dark flex items-center justify-center shadow-[0_6px_14px_rgba(252,128,25,0.3)] group-hover:scale-105 transition-transform">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="13" r="7.5" stroke="#FFFFFF" strokeWidth="2.2" />
                <path
                  d="M12 8.5V13L15.2 14.8"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M8.5 3.5H15.5" stroke="#FFF1E5" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="leading-none">
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-black tracking-tight text-lc-ink">LastCall</span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-lc-orange-soft text-lc-orange-dark uppercase tracking-wider">
                  Demo
                </span>
              </div>
              <span className="block text-[10px] font-medium text-lc-muted mt-0.5">
                by Swiggy · Campus Concept
              </span>
            </div>
          </Link>

          {effectiveRole === 'student' && (
            <div className="hidden lg:flex items-center pl-3 ml-1 border-l border-[rgba(37,37,37,0.1)]">
              <label htmlFor="header-campus-select" className="sr-only">
                Campus area filter
              </label>
              <div className="relative flex items-center">
                <MapPin
                  className="w-3.5 h-3.5 text-lc-orange absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="header-campus-select"
                  value={studentProfile?.campusArea || 'Demo Campus (All)'}
                  onChange={(e) => setSelectedCampusArea(e.target.value)}
                  className="h-9 pl-8 pr-7 rounded-xl bg-white/80 hover:bg-white border border-[rgba(37,37,37,0.1)] text-xs font-medium text-lc-ink appearance-none cursor-pointer"
                >
                  {CAMPUS_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-3.5 h-3.5 text-lc-muted absolute right-2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
          )}
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-lc-orange-soft text-lc-orange-dark font-bold'
                      : 'text-lc-ink/80 hover:bg-black/5 hover:text-lc-ink'
                  }`
                }
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] font-bold bg-lc-orange text-white leading-tight">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Demo Role Switcher + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center p-1 rounded-xl bg-[#f3ede5] border border-[rgba(37,37,37,0.08)]"
            role="group"
            aria-label="Demo role switcher"
          >
            {ROLES.map((r) => {
              const Icon = r.icon;
              const active = effectiveRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRoleSwitch(r)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-lc-orange-dark shadow-sm font-bold'
                      : 'text-lc-muted hover:text-lc-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={resetDemoData}
            title="Reset demo data to initial state"
            aria-label="Reset demo data"
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium text-lc-muted hover:text-lc-ink hover:bg-black/5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 rounded-xl bg-white/80 border border-[rgba(37,37,37,0.1)] text-lc-ink"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden overflow-hidden border-t border-[rgba(37,37,37,0.08)] bg-white/95 backdrop-blur-md"
          >
            <div className="p-4 space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-lc-muted mb-2">
                  Demo Mode — Switch Role
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => {
                    const Icon = r.icon;
                    const active = effectiveRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleRoleSwitch(r)}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-lc-orange text-white border-lc-orange'
                            : 'bg-white text-lc-ink border-[rgba(37,37,37,0.1)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {effectiveRole === 'student' && (
                <div>
                  <label
                    htmlFor="mobile-campus-select"
                    className="block text-[11px] font-bold uppercase tracking-wider text-lc-muted mb-1.5"
                  >
                    Campus Area
                  </label>
                  <select
                    id="mobile-campus-select"
                    value={studentProfile?.campusArea || 'Demo Campus (All)'}
                    onChange={(e) => setSelectedCampusArea(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.14)] bg-white text-sm"
                  >
                    {CAMPUS_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                          isActive
                            ? 'bg-lc-orange-soft text-lc-orange-dark font-bold'
                            : 'text-lc-ink hover:bg-black/5'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        {item.label}
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-lc-orange text-white">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border border-[rgba(37,37,37,0.12)] text-lc-ink hover:bg-black/5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Demo Data
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
