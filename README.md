# LastCall — Campus Edition (by Swiggy · Concept Prototype)

**LastCall** is a campus-first closing-time surplus food marketplace MVP built with React, Vite, Tailwind CSS, Framer Motion, and Recharts. Restaurant partners publish confirmed, unserved end-of-day inventory near closing time, students discover and reserve affordable meals for pickup, partners verify pickup codes for handover, and platform admins monitor marketplace metrics and safety reports.

> **Concept & Compliance Disclaimer:** This project is an interactive **concept prototype running in Demo Mode**, not an official Swiggy product. All partner kitchens, dishes, prices, reservations, and metrics operate on seeded demo data around a fictional **"Demo Campus"** with local browser persistence. Commercial launch requires qualified legal and regulatory review of applicable **FSSAI** rules, food-business licensing, hot/cold-chain handling, allergen disclosure, and batch traceability obligations.

---

## Quick Start

```bash
# Clone the repository
git clone https://github.com/harshkumar9000/Swiggy.git
cd Swiggy

# Install dependencies
npm install

# Start the local development server
npm run dev

# Run unit & UI integration tests
npm test

# Build production bundle
npm run build

# Preview production build
npm run preview
```

No environment variables, database keys, or external APIs are required to run the app. See [`.env.example`](.env.example) for optional integration variables (`VITE_DATA_SOURCE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

---

## Core Marketplace Loop & Features

1. **Partner Lists Confirmed Surplus (`/partner/listings/new`)**
   - Validated form requiring reference menu price, strictly lower LastCall price, positive integer stock, future pickup window, explicit preparation/packing/consume-by timestamps, handling instructions, allergen disclosure, and a mandatory food-safety eligibility attestation.
   - Supports 12 curated local kitchen photos or local file upload.
2. **Student Discovery & Filtering (`/`)**
   - Hero spotlight with selective liquid-glass stats panel, campus zone selector, live search across dish/restaurant/cuisine, category chips (`All`, `Veg`, `Non-veg`, `Snacks`, `Meals`, `Bakery`, `Beverages`), budget/distance/deadline filters, sorting, an **"Ending soon"** horizontal rail, and live countdowns.
   - Save/favourite toggle synced to `/saved`.
3. **Listing Transparency & Reservation (`/listing/:id`)**
   - Displays partner-supplied preparation time, packing time, pickup window, partner-confirmed consume-by deadline, handling notes, allergens, and an explicit non-certification trust notice.
   - Bounded quantity stepper, ₹0 pickup fee breakdown, cancellation policy (`> 15` minutes before pickup closes), and unique `LC-XXXX` pickup code + deterministic SVG pickup token.
   - Guards against overselling and negative inventory; listings automatically transition to `sold_out` at `0` remaining and `expired` when `pickupEnd` passes.
4. **Student Reservations & Reporting (`/reservations`)**
   - Tabs for **Upcoming**, **Completed**, and **Cancelled / Expired** reservations, pickup code/QR token viewer, policy-checked cancellation (returning portions to stock), and a **Report a concern** modal wired directly into the Admin queue.
5. **Partner Inventory & Handover (`/partner`, `/partner/listings`, `/partner/orders`)**
   - Switch between all 5 seeded campus kitchens, view KPIs and simulated recovered sales, adjust stock (blocked from dropping below reserved + handed-over units), edit eligible fields, pause/resume/cancel/sold-out listings, and verify pickup codes (`LC-XXXX`) to mark orders handed over.
6. **Admin Moderation & Safety Ops (`/admin`)**
   - Live demo marketplace KPIs, a data-backed Recharts portion breakdown chart by restaurant, chronological activity feed, restaurant/listing moderation (suspend/reinstate with reason), and safety report review/resolution.

---

## Demo Roles & Routes

Use the **Demo Role Switcher** in the header (or `/profile`) to explore every persona without real authentication:

| Role | Route | Description |
| --- | --- | --- |
| Student | `/` | Campus discovery, filters, sorting, and quick reserve |
| Student | `/listing/:id` | Dish details, food-handling times, allergens, and reservation |
| Student | `/reservations` | Upcoming, completed, and closed reservations + pickup codes |
| Student | `/saved` | Saved/favourited surplus offers |
| Student | `/profile` | Demo student preferences, role switcher, and **Reset Demo Data** |
| Partner | `/partner` | Partner KPIs, recent queue, and inventory snapshot |
| Partner | `/partner/listings/new` | Publish new closing-time surplus listing |
| Partner | `/partner/listings` | Stock adjustments, edits, pause/resume, sold out, cancel |
| Partner | `/partner/orders` | Reservation queue with pickup-code handover verification |
| Admin | `/admin` | Marketplace KPIs, chart, activity feed, moderation, and safety queue |

---

## Seeded Demo Data & Reset

- **Seed contents:** 5 fictional campus kitchens, 12 distinct dishes with custom local food photography in `public/images/`, 23 inventory-consistent reservations across states, and 2 safety reports.
- **Relative timestamps:** Seeded batch and pickup times are calculated relative to `Date.now()` at initialization so countdowns and active pickup windows behave realistically at any time.
- **Persistence:** State persists in browser `localStorage` under `lastcall_campus_demo_v1`.
- **Resetting:** Click **Reset** in the top navigation bar or **Reset demo data** on `/profile` to restore the clean initial dataset.

---

## Architecture

```text
├── public/
│   ├── images/             # 12 custom food photography assets (.jpg)
│   └── favicon.svg
├── src/
│   ├── app/                # App shell, MotionConfig, lazy-loaded React Router routes
│   ├── components/
│   │   ├── feedback/       # EmptyState, ErrorState, SkeletonCard, ToastContainer
│   │   ├── food/           # SurplusCard, FoodImage, CountdownText, ReserveModal, PickupQrToken, ReportConcernModal
│   │   ├── layout/         # AppShell, Header, BottomNav
│   │   ├── restaurant/     # PartnerHeaderBar
│   │   └── ui/             # Badge, Button, Chip, DietaryMarker, GlassPanel, Modal
│   ├── data/               # Mock restaurants, listings, reservations, safety reports & activity log
│   ├── features/           # Domain screens (discovery, listing-detail, reservations, partner-dashboard, admin-dashboard, profile)
│   ├── hooks/              # useNow wall-clock tick hook
│   ├── services/           # storageService, listingService, reservationService, adminService
│   ├── store/              # AppContext reactive state & service wrappers
│   ├── styles/             # tokens.css & globals.css (Roboto, #FC8019 palette, liquid glass)
│   ├── test/               # Vitest unit & React Testing Library end-to-end UI tests
│   └── utils/              # currency, time, availability, validation
├── .env.example
├── .gitignore
├── package.json
└── vite.config.js
```

---

## Simulated vs. Production Requirements

- **Functional in Demo MVP:** All student discovery/filtering/saving/reserving/cancellation, negative-stock guards, real-time countdowns/expiry, partner listing validation/CRUD/handover verification, and admin moderation/safety-report workflows.
- **Mocked for Demo (Backend Needed Before Launch):** Real user auth & server-enforced RBAC, Postgres/Supabase row-level locking for multi-user concurrency, live payment/refund settlement, cryptographic pickup tokens, and verified FSSAI licensing/traceability workflows.
