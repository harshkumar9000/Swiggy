import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Info } from 'lucide-react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { ToastContainer } from '../feedback/ToastContainer';

export function AppShell() {
  const location = useLocation();
  const modeLabel = location.pathname.startsWith('/partner')
    ? 'Restaurant Partner Demo Mode'
    : location.pathname.startsWith('/admin')
      ? 'Platform Admin Demo Mode'
      : 'Student Demo Mode';

  return (
    <div className="min-h-screen flex flex-col bg-lc-bg text-lc-ink">
      <Header />

      {/* Explicit non-intrusive Demo Mode notice */}
      <div className="bg-lc-orange-soft/70 border-b border-[#ffd9b8] px-4 py-1.5 text-center text-[11px] sm:text-xs text-lc-ink/85">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Info className="w-3.5 h-3.5 text-lc-orange-dark shrink-0" aria-hidden="true" />
          <span>
            <strong>{modeLabel}:</strong> Concept prototype with simulated Demo Campus restaurants
            and local browser storage. Not an official Swiggy product.
          </span>
        </span>
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        <Outlet />
      </main>

      <footer className="hidden md:block border-t border-[rgba(37,37,37,0.08)] bg-white/80 py-6 px-6 text-xs text-lc-muted">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-lc-ink">LastCall Campus Edition (by Swiggy · Concept)</p>
            <p className="mt-0.5">
              Demo inventory marketplace for confirmed, unserved end-of-day food offers around Demo
              Campus.
            </p>
          </div>
          <p className="max-w-md text-[11px] leading-relaxed">
            Food safety note: Preparation, packing, and consume-by details are partner-supplied.
            LastCall does not certify food safety. Commercial rollout requires qualified FSSAI
            compliance and traceability review.
          </p>
        </div>
      </footer>

      <BottomNav />
      <ToastContainer />
    </div>
  );
}
