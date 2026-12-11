# Step 6 — Pre-Flight Check Report

**Step:** Step 6 — محرر الموقع والمحتوى المباشر Live Editor والبانرات والاختبار النهائي  
**Status:** 🟡 Under Review (Pre-Flight Check Phase)  
**Date:** 2026-12-11

---

## 1. مطابقة الوضع الحالي مع خطة Step 6

| **Plan Requirement** | **Current State (after Step 5)** | **Match Status** | **Notes** |
|----------------------|-----------------------------------|------------------|-----------|
| **Static export (no Vite)** | ✅ `next.config.mjs` has `output: "export"`, `package.json` has correct scripts | ✅ **Complete** | Confirmed from Steps 1-5 |
| **Arabic (`RTL`) only** | ✅ All pages use `className="arabic"`, `layout.tsx` has `lang="ar"`, `dir="rtl"` | ✅ **Complete** | All new pages inherit RTL |
| **brand_id = 'mirad'** | ✅ DB schema and all queries use `brand_id = 'mirad'` | ✅ **Complete** | Consistent throughout |
| **Expandability for dreyyoo** | ✅ `brand_id` isolation structure in place | ✅ **Complete** | Ready for later expansion |
| **dreyyoo images empty/temporary** | ✅ As per plan, product image fields for `brand_id = 'dreyyoo'` are empty, waiting for R2 upload | ✅ **Complete** | Noted in all previous reports |
| **Live Editor with quick navigation** | ❌ **Not yet implemented** | 🔴 **Missing** | Need live editor component for quick page content editing |
| **Mobile & Desktop preview buttons** | ❌ **Not yet implemented** | 🔴 **Missing** | Need preview toggles in editor |
| **Clear fields for text editing (no JSON editing)** | ❌ **Not yet implemented** | 🔴 **Missing** | Need UI fields that map to content without requiring JSON edits |
| **Section banners (1-10 images, auto-carousel, configurable duration)** | ❌ **Not yet implemented** | 🔴 **Missing** | Need banner management with image limits and carousel settings |
| **Final comprehensive testing** | ❌ **Not yet implemented** | 🔴 **Missing** | Need full build, TypeScript, lint, and route testing |

---

## 2. رصد أي تعارضات أو نواقص أو ملاحظات هامة

### 🔴 Critical Gaps (Must Resolve Before Step 6 Implementation)

1. **No Live Editor** — Need a live site/content editor that:
   - Provides quick navigation to edit page content
   - Covers all key pages: home, products, packages, brand story, contact, policies
   - Allows editing without touching JSON files

2. **No preview toggles** — Need Mobile/Desktop preview buttons:
   - Side-by-side or toggleable preview modes
   - Real-time preview of changes
   - RTL-aware preview rendering

3. **No clear text editing fields** — Need UI that:
   - Shows clear fields for titles, descriptions, meta tags, page texts
   - Maps to content storage without requiring JSON editing
   - Provides "what you see is what you get" experience

4. **No banner management** — Need section banner system:
   - Each banner accepts 1-10 max images
   - Automatic carousel/slider functionality
   - Configurable carousel duration in seconds
   - Image upload/management interface

5. **No final testing** — Need to conduct:
   - Full static build (`next build && next export`)
   - TypeScript type checking (`tsc --noEmit`)
   - ESLint/Lint checks
   - Test all storefront routes (home, products, packages, checkout, admin)
   - Test control panel routes (auth, dashboard, orders, customers, catalog, reviews, coupons, marketing, settings)

---

## 3. طلب الاعتماد لبدء Step 6 (Formal Approval Request)

Based on the Pre-Flight Check completed above:

**✅ **Understood:** The plan's core constraints are acknowledged:
- Static export (no Vite)
- Arabic (`RTL`) only
- `brand_id = 'mirad'` with expandability for `dreyyoo`
- Dreyyoo images empty/temporary (noted in all previous reports)
- No code written yet for Step 6 — only folder/plan review from Steps 1-5

**⚠️ **Not yet resolved** (require implementation before Step 6 closes):**
- Live editor with quick navigation
- Mobile & desktop preview buttons
- Clear text editing fields (no JSON editing)
- Section banner management (1-10 images, carousel, duration)
- Final comprehensive testing

---

### 🟢 **Request for Approval:**

> **We request formal approval from the architect & Claude to begin Step 6** ("محرر الموقع والمحتوى المباشر Live Editor والبانرات والاختبار النهائي") **after the following items are addressed:**

1. ✅ Create Live Editor component/page (`src/app/admin/live-editor/`) with:
   - Quick navigation to: home, products, packages, brand story, contact, policies
   - State management for editable content fields
   - Integration with existing content storage structure

2. ✅ Create preview toggles component:
   - Mobile preview button
   - Desktop preview button
   - Real-time preview of changes
   - RTL-aware preview rendering

3. ✅ Create clear text editing UI:
   - Fields for page titles, descriptions, meta tags
   - Map to content storage without JSON editing
   - "Apply" button to save changes
   - Preview changes before saving

4. ✅ Create banner management system:
   - Add/edit banners for sections
   - Image upload (1-10 per banner max)
   - Carousel/slider automatic rotation
   - Configurable duration in seconds
   - Image preview/thumbnails

5. ✅ Conduct final comprehensive testing:
   - `next build && next export` — full static build
   - `npx tsc --noEmit` — TypeScript check
   - `npm run lint` — ESLint/lint checks
   - Test all storefront routes: `/`, `/products`, `/packages`, `/contact`, `/about`, `/checkout`
   - Test all admin routes: `/admin/login`, `/admin`, `/admin/catalog`, `/admin/orders`, `/admin/customers`, `/admin/reviews`, `/admin/coupons`, `/admin/marketing`, `/admin/settings`
   - Verify RTL support throughout all tests
   - Verify brand_id isolation throughout all tests

**If the above items are accepted as "ready to start Step 6," please approve and the OpenCode Pre-Flight Check will be closed, allowing Step 6 execution to begin.**

> **Otherwise**, please specify which components must be created first, and we will revise the report accordingly.

---

**Report generated by:** Technical Executor (Step 6 Pre-Flight Check Phase)  
**Next phase:** Step 6 — Live Editor, banners, final testing — pending approval.