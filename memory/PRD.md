# PRD — HouseHunt (House Rent Management System)

## Original Problem Statement
Build a full-stack House Rent Management System where users can browse rental properties, post listings, manage booking requests, and support admin moderation. Required modules include authentication, role-based access control, property CRUD, filtering (location/price/type), booking status flow (pending/approved/rejected), responsive frontend UX, and production-style validations.

## Architecture Decisions
- **Backend stack:** FastAPI + MongoDB (Motor async client), JWT auth (python-jose), password hashing (passlib/bcrypt).
- **Frontend stack:** React + React Router + Axios + Tailwind + shadcn/ui + Sonner toasts.
- **Roles implemented:** `tenant`, `owner`, `admin`.
- **Security model:** Bearer token auth with role-guarded endpoints and route guards on frontend.
- **Data model strategy:** UUID string IDs for app entities, Mongo `_id` excluded from API responses to avoid BSON serialization issues.
- **Admin bootstrapping:** Admin account auto-seeded from backend env (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).

## What’s Implemented
- **Auth & RBAC**
  - Register/login/me endpoints.
  - JWT issuance + verification.
  - Role-restricted backend actions and protected frontend routes.
- **Property Management**
  - Owner/admin property create, update, delete.
  - Public property listing with filters: search, location, min/max price, property type.
  - Property details page.
  - Owner edits set listing back to pending for moderation.
- **Booking Workflow**
  - Tenant booking request submission via dialog.
  - Owner/admin booking status update (approve/reject).
  - Tenant and owner booking views.
- **Admin Moderation**
  - Pending listings queue.
  - Approve/reject property endpoint and dashboard UI.
- **Dashboards**
  - Tenant, Owner, and Admin dashboards with metrics cards.
- **UI/UX implementation**
  - Premium real-estate visual style (rich hero imagery, emerald/stone palette, serif heading typography).
  - Responsive navbar with role-aware links.
  - Favorites/shortlist feature via localStorage.
  - `data-testid` coverage added to interactive and key user-facing elements.

## Testing Summary
- **Backend integration tests:** `8 passed` via pytest (`/app/backend/tests/backend_test.py`).
- **Manual UI validation via Playwright screenshots:**
  - Home, login, admin dashboard flow.
  - Tenant registration + booking dialog submit.
  - Owner listing creation + admin approval flow.

## Prioritized Backlog
### P0 (Critical Next)
- Add pagination/sorting to property browse and dashboard tables.
- Add stronger form-level validation feedback and error surfaces.
- Add rate limiting + brute-force protection for auth routes.

### P1 (Important)
- Add richer owner dashboard controls (status filters, quick actions, inline edits).
- Add tenant cancel booking request action and booking activity timeline.
- Add image fallback/upload helper UX for listing creation.

### P2 (Enhancements)
- Add map-based browsing and neighborhood insights.
- Add saved search alerts and email notifications.
- Add analytics dashboard widgets for listing performance.

## Next Tasks
1. Implement pagination + sorting across `/properties`, owner listings, and bookings.
2. Add robust frontend validation messages for all forms (auth/property/booking).
3. Add booking cancellation flow for tenants with audit-safe status transitions.


## Latest Enhancement — India Localization
- Currency display changed to **₹ short format** across cards/details/dashboards (e.g., ₹85K, ₹1.2L, ₹1Cr).
- Property ecosystem localized for India: updated property types to **Flat, Independent House, PG, Villa, Studio, Builder Floor**.
- Filters/forms updated for Indian city and rent context (Mumbai/Bengaluru style placeholders, INR labels).
- Existing demo/property data localized to Indian titles, cities, amenities, and realistic monthly INR rent values.
