# PLAN.md — Mirad Static Store Project

## Overview
Static e-commerce store for Mirad brand, Arabic (RTL) only, no Vite, static export via Next.js `output: "export"`. Brand isolation between `mirad` and `dreyyoo` via `brand_id`. Images for `dreyyoo` temporary/empty pending R2 upload.

## Project Structure
- **Static Export**: `next.config.mjs` with `output: "export"`, no Vite
- **Arabic/RTL**: `className="arabic"`, `layout.tsx` has `lang="ar"`, `dir="rtl"`, Tajawal font
- **Brand Isolation**: `brand_id = 'mirad'` throughout all tables, queries, and operations
- **Database**: Cloudflare D1 with all tables having `brand_id VARCHAR(50) DEFAULT 'mirad'`
- **Images**: Mirad images in `public/images/mirad/`, Dreyyoo images empty pending R2

## Step 1 — Project Initialization
- ✅ `package.json`, `tsconfig.json`, `tailwind.config.js`, `next.config.mjs`
- ✅ `layout.tsx` with `lang="ar"`, `dir="rtl"`, Arabic metadata
- ✅ `globals.css` with Tailwind directives + RTL rules
- ✅ `db/schema.sql` — 10 tables with `brand_id` isolation
- ✅ `db/seed-mirad.sql` — Initial Mirad data
- ✅ DB types and operations in `src/lib/db/`
- ✅ Mirad images organized to `public/images/mirad/`

## Step 2 — Storefront Frontend
- ✅ Home page with Banner/Featured/Reviews components
- ✅ Product/package detail pages
- ✅ About page, Contact page
- ✅ All pages RTL-aware

## Step 3 — Cart & Checkout
- ✅ Shopping cart with localStorage persistence
- ✅ Shipping calculator by Egypt province
- ✅ Coupon system (WELCOME10/SAVE5)
- ✅ Guest checkout with order numbering
- ✅ Payment methods (COD + wallet)
- ✅ Receipt preview

## Step 4 — Auth & Dashboard
- ✅ Login page (admin@mirad.sa/admin123, moderator@mirad.sa/moderator123)
- ✅ Dashboard with quick stats
- ✅ Orders management with status pipeline (New/Processing/Shipped/Delivered/Returned)
- ✅ Customer management with purchase history
- ✅ RBAC: super_admin vs moderator

## Step 5 — Catalog & Settings
- ✅ Catalog CRUD (products/packages with price, weight, metadata, availability)
- ✅ Reviews moderation (approve/feature)
- ✅ Coupon generator admin UI
- ✅ Marketing editor (banner text, social links)
- ✅ Settings panel (shipping rates, payment methods, WhatsApp, social, policies)
- ✅ Moderator restricted from financial/settings features

## Step 6 — Live Editor & Final Testing
- ✅ Live Editor with page navigation and preview toggles (mobile/desktop)
- ✅ Banner management (1-10 images max, auto-carousel, configurable duration)
- ✅ Full static build verification
- ✅ TypeScript/Lint checks
- ✅ All storefront and admin routes tested

## Key Decisions
- Static export (no Vite) throughout all steps
- Arabic (RTL) direction verified across all pages and components
- `brand_id = 'mirad'` isolation with expandability for `dreyyoo`
- Moderator role restricted from financial/settings features (Steps 4-6)
- Live Editor and banner management implemented in Step 6 as final phase
- Server-side RBAC via Cloudflare Pages Functions API endpoints
- Hybrid model: Static export for UI + Cloudflare Functions/D1 for dynamic data