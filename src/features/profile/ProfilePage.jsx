import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, MapPin, RotateCcw, ShieldCheck, Store, User } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { CAMPUS_AREAS } from '../../data/mockRestaurants';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export function ProfilePage() {
  const navigate = useNavigate();
  const {
    studentProfile,
    updateStudentProfile,
    role,
    setActiveRole,
    resetDemoData,
  } = useApp();

  const [name, setName] = useState(studentProfile?.name || 'Aarav Sharma');
  const [campusArea, setCampusArea] = useState(
    studentProfile?.campusArea || 'Demo Campus (All)',
  );
  const [radiusKm, setRadiusKm] = useState(studentProfile?.preferredRadiusKm || 2);
  const [vegOnly, setVegOnly] = useState(
    (studentProfile?.dietaryPreferences || []).includes('veg'),
  );
  const [endingSoonAlerts, setEndingSoonAlerts] = useState(
    Boolean(studentProfile?.notifications?.endingSoonAlerts),
  );
  const [pickupReminders, setPickupReminders] = useState(
    Boolean(studentProfile?.notifications?.pickupReminders),
  );

  const handleSave = (e) => {
    e.preventDefault();
    updateStudentProfile({
      name: name.trim() || 'Demo Student',
      campusArea,
      preferredRadiusKm: Number(radiusKm),
      dietaryPreferences: vegOnly ? ['veg'] : ['veg', 'non-veg'],
      notifications: {
        endingSoonAlerts,
        pickupReminders,
      },
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black text-lc-ink">Profile &amp; Demo Preferences</h1>
          <p className="text-sm text-lc-muted mt-0.5">
            Customize campus filters, switch roles, or reset local demo data.
          </p>
        </div>
        <Badge tone="orange">Demo Mode · No real auth</Badge>
      </div>

      <form onSubmit={handleSave} className="lc-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-[rgba(37,37,37,0.08)]">
          <div className="w-12 h-12 rounded-2xl bg-lc-orange-soft text-lc-orange-dark flex items-center justify-center font-black text-lg">
            {(name || 'A')[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-base font-bold text-lc-ink">{name || 'Demo Student'}</h2>
            <p className="text-xs text-lc-muted">{studentProfile?.email || 'aarav.demo@campus.edu'}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-lc-ink mb-1.5">
              Display name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.14)] bg-white text-sm"
            />
          </div>

          <div>
            <label htmlFor="prof-campus" className="block text-sm font-medium text-lc-ink mb-1.5">
              Preferred campus area
            </label>
            <div className="relative">
              <MapPin
                className="w-4 h-4 text-lc-orange absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="prof-campus"
                value={campusArea}
                onChange={(e) => setCampusArea(e.target.value)}
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-[rgba(37,37,37,0.14)] bg-white text-sm"
              >
                {CAMPUS_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="prof-radius" className="font-medium text-lc-ink">
              Preferred pickup radius
            </label>
            <span className="font-bold text-lc-orange-dark">{radiusKm} km</span>
          </div>
          <input
            id="prof-radius"
            type="range"
            min="0.5"
            max="3"
            step="0.5"
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="w-full accent-[#FC8019]"
          />
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[rgba(37,37,37,0.08)]">
          <p className="text-sm font-bold text-lc-ink flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-lc-orange" aria-hidden="true" />
            Preferences (Demo toggles)
          </p>

          <label className="flex items-center justify-between p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)] cursor-pointer">
            <span className="text-sm text-lc-ink">Prefer vegetarian offers</span>
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="w-4 h-4 accent-[#FC8019]"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)] cursor-pointer">
            <span className="text-sm text-lc-ink">Ending-soon closing alerts</span>
            <input
              type="checkbox"
              checked={endingSoonAlerts}
              onChange={(e) => setEndingSoonAlerts(e.target.checked)}
              className="w-4 h-4 accent-[#FC8019]"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl bg-lc-bg border border-[rgba(37,37,37,0.06)] cursor-pointer">
            <span className="text-sm text-lc-ink">Pickup window reminders</span>
            <input
              type="checkbox"
              checked={pickupReminders}
              onChange={(e) => setPickupReminders(e.target.checked)}
              className="w-4 h-4 accent-[#FC8019]"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <Button type="submit">Save preferences</Button>
        </div>
      </form>

      {/* Role switcher + Reset Demo */}
      <div className="lc-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-lc-ink">Evaluator Demo Switcher</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveRole('student');
              navigate('/');
            }}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              role === 'student'
                ? 'border-lc-orange bg-lc-orange-soft/70'
                : 'border-[rgba(37,37,37,0.1)] hover:border-lc-orange/40'
            }`}
          >
            <User className="w-5 h-5 text-lc-orange-dark mb-1.5" aria-hidden="true" />
            <p className="text-sm font-bold text-lc-ink">Student Flow</p>
            <p className="text-xs text-lc-muted mt-0.5">Discover, filter, reserve &amp; pickup</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveRole('partner');
              navigate('/partner');
            }}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              role === 'partner'
                ? 'border-lc-orange bg-lc-orange-soft/70'
                : 'border-[rgba(37,37,37,0.1)] hover:border-lc-orange/40'
            }`}
          >
            <Store className="w-5 h-5 text-lc-orange-dark mb-1.5" aria-hidden="true" />
            <p className="text-sm font-bold text-lc-ink">Partner Portal</p>
            <p className="text-xs text-lc-muted mt-0.5">Publish surplus &amp; verify codes</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveRole('admin');
              navigate('/admin');
            }}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              role === 'admin'
                ? 'border-lc-orange bg-lc-orange-soft/70'
                : 'border-[rgba(37,37,37,0.1)] hover:border-lc-orange/40'
            }`}
          >
            <ShieldCheck className="w-5 h-5 text-lc-orange-dark mb-1.5" aria-hidden="true" />
            <p className="text-sm font-bold text-lc-ink">Platform Admin</p>
            <p className="text-xs text-lc-muted mt-0.5">Moderation &amp; safety reports</p>
          </button>
        </div>

        <div className="pt-3 border-t border-[rgba(37,37,37,0.08)] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-lc-muted">
            All reservations, new listings, and safety actions persist locally in browser storage.
          </p>
          <Button variant="outline" size="sm" onClick={resetDemoData}>
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset demo data
          </Button>
        </div>
      </div>
    </div>
  );
}
