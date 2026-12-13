# TURQUIA ALIGNMENT
## Multi-Platform Audit & Stabilization Plan

**Baseline:** 13/12/2026 (BRT)  
**Repository:** lnpott/Turquia-Marica  
**Baseline commit:** 81bf65e80b96d43e8f70e0e32d1161db3941d4a9  
**Scope:** GitHub, frontend/API, Supabase, Vercel, operational documentation  
**Mode:** evidence-led; no commercial data changes and no production database writes during this audit.

## 1. Purpose and operating rules

TURQUIA ALIGNMENT is the shared execution plan for human operators and multiple AI agents. It keeps code, frontend expectations, database schema/permissions, deployment configuration and operational decisions aligned.

Rules:
- Verify each claim against the current source. Historical documents are context, not proof of current state.
- Mark every finding as VERIFIED, PARTIALLY VERIFIED, UNVERIFIED or RECOMMENDATION.
- Separate implemented in code, applied to a remote service, tested end-to-end and approved by the store.
- Never expose tokens, service-role keys, customer personal data or decrypted environment values.
- Do not invent prices, products, options, delivery rules, opening hours or operational approvals.
- No paid upgrades or additional infrastructure. Cost target remains R$ 0 / US$ 0.
- Do not create, edit or delete production orders or commercial data during technical validation.
- Keep Production checkout disabled until every release gate and store approval is satisfied.

## 2. Current cross-platform baseline

### GitHub

| Item | Current evidence | Status |
|---|---|---|
| Default branch | main at 81bf65e80b96d43e8f70e0e32d1161db3941d4a9 | VERIFIED |
| Latest integrated documentation change | PR #115 merged at 81bf65e | VERIFIED |
| Canonical project docs | PRODUTO.md, ROADMAP.md, TURQUIA_AI_CONTEXT.md, AGENTS.md and REGISTRO-OPERACIONAL.md | VERIFIED |
| Admin follow-up | Issue #114 remains open and needs its gates reconciled with this plan | VERIFIED |
| Current implementation audit | App routes, catalog hook, checkout page, AdminPage and API handlers inspected | VERIFIED for inspected files; not a full repository-wide code review |

### Vercel

| Item | Current evidence | Status |
|---|---|---|
| Project | turquia-marica, Vite, Node.js 22.x | VERIFIED |
| Production deployment | dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy, READY | VERIFIED |
| Published commit | 81bf65e80b96d43e8f70e0e32d1161db3941d4a9 | VERIFIED |
| Production alias | https://turquia-marica.vercel.app | VERIFIED |
| Production function region | gru1 | VERIFIED |
| Production checkout gates | CHECKOUT_ENABLED=false and VITE_CHECKOUT_ENABLED=false, read from non-secret configuration metadata | VERIFIED |
| Preview Supabase isolation | Preview has Supabase URL and service-role environment entries, but values were not exposed/read; target project cannot be established from metadata | UNVERIFIED |
| Preview deployment pause | A request to disable Preview deployments was sent through the Vercel project API to preserve the Hobby deployment allowance. The available project-read response does not expose this setting for read-after-write confirmation | PARTIALLY VERIFIED |

Deployment-budget rules:
- Do not create test deployments merely to inspect a page or repeat a build.
- Run lint, unit tests, E2E and build locally or in GitHub Actions first.
- Keep Preview deployments paused while Preview database isolation is unproven; re-enable only when a controlled Preview test window is planned.
- Do not rely on Vercel Ignored Build Step as a quota-saving mechanism: Vercel documentation states that canceled deployments still count toward deployment quotas.
- Do not merge documentation-only work solely to force a Production deployment. Keep documentation PRs separate and merge when the release/deployment window is appropriate.
- Never use a Production deployment as a substitute for a safe Preview test.

### Supabase

| Item | Current evidence | Status |
|---|---|---|
| Project | turquia-lanches, ref sxpsewnfgpkppqivzvcc, sa-east-1 | VERIFIED |
| Database | ACTIVE_HEALTHY, PostgreSQL 17.12 | VERIFIED |
| Migration ledger | 11 remote migrations | VERIFIED |
| Git migration files | 11 files in supabase/migrations; names and versions match the remote ledger | VERIFIED |
| Supabase branch main | FUNCTIONS_DEPLOYED; preview project ACTIVE_HEALTHY | VERIFIED |
| Business tables | RLS enabled on all eight tables (latest audit and current findings) | VERIFIED |
| Data counts | 18 products, 5 categories, 3 delivery zones, 1 order, 1 order item, 0 option snapshots | VERIFIED by read-only SQL |
| Product prices | All 18 products currently have price_cents=1412 (R$ 14,12), test data only | VERIFIED by read-only SQL |
| Public order-table grants | anon and authenticated have no SELECT/INSERT/UPDATE/DELETE/TRUNCATE on orders, order_items or order_item_options | VERIFIED by read-only SQL |
| service_role order privileges | SELECT/UPDATE/DELETE/TRUNCATE true; direct INSERT false on all three order tables | VERIFIED by read-only SQL |
| create_order(jsonb) | SECURITY DEFINER, empty search_path, EXECUTE for service_role only; anon/authenticated denied | VERIFIED by read-only SQL |
| supabase_admin default ACL | Broad future table/sequence/function privileges remain granted to anon, authenticated and service_role | VERIFIED by read-only SQL |
| Ability to repair default ACL | Current connected database role is not a member of supabase_admin; no supported privilege to alter that owner's defaults was established | VERIFIED limitation |
| Supabase advisors | Three INFO findings for RLS tables without policies on order tables; five INFO unused-index findings | VERIFIED |

The RLS-without-policy findings on order tables are compatible with the current backend-only access design while public grants remain absent. Unused-index findings are informational; do not remove indexes without workload and query-plan evidence.

## 3. Frontend and API alignment

### Public application

Routes confirmed in src/App.jsx:
- /: institutional homepage.
- /cardapio and /localizacao: redirects to homepage anchors.
- /sacola: cart.
- /checkout: checkout UI.
- /pedido/confirmado: order confirmation.
- /admin: administrative panel.
- /visual-qa-demo: conditional route only when the demo flag is enabled.

The shared catalog hook reads categories, products and delivery zones from Supabase. Product names and prices are remote data; local menu assets may supplement images only. The hook refreshes every 15 seconds, on focus/visibility changes and after the admin catalog-updated event. If the remote catalog fails, it clears commercial products rather than presenting a local fallback as authoritative.

Checkout requires the frontend gate VITE_CHECKOUT_ENABLED=true, confirmed remote catalog state, valid cart lines and a matching delivery zone. The server-side /api/orders handler independently requires CHECKOUT_ENABLED=true before calling create_order. Both Production gates are currently false.

### Existing admin capability

Confirmed in src/pages/AdminPage.jsx, api/admin.js and documentacao/ADMIN-OPERACIONAL.md:
- Admin token held in component memory, not persisted to sessionStorage.
- GET returns products and up to 50 most recent orders.
- Product PATCH supports only price_cents and status (active, out_of_stock, hidden).
- Order PATCH supports only status.
- UI supports order search/status filtering, product search, manual refresh and 30-second refresh while visible.
- API requires ADMIN_TOKEN and uses SUPABASE_SERVICE_ROLE_KEY only server-side.
- UI updates only after a successful API response; a catalog-updated event refreshes the public catalog.

### Missing admin scope

These are not implemented in the inspected admin API/UI and remain planned:
- Category CRUD, slug validation, visibility and ordering.
- Full product create/edit: name, description, image, category and display order.
- Option groups/options, required/min/max constraints and additional prices.
- Delivery-zone management, fees, availability and limits.
- Opening hours and closure rules.
- Order history beyond the latest 50, with pagination.
- Durable admin audit log (actor, timestamp, entity and changed fields, without secrets).
- Concurrency protection/version checks and confirmation for critical actions.

Do not label the admin panel “complete” until these features are implemented and tested.

## 4. Execution gates

### P0 — Infrastructure and security blockers

1. **P0-01: supabase_admin default ACL.** Obtain a supported administrative path to review and correct the default privileges for objects created by supabase_admin in public. Do not attempt role escalation or bypass. Verify the effective defaults after the authorized correction.
2. **P0-02: service_role least privilege.** Review why service_role has DELETE and TRUNCATE on all order tables. Map every backend operation and retention/maintenance dependency, propose the minimum grants, prepare a reversible migration and tests. Do not revoke privileges until dependencies and rollback are reviewed.
3. **P0-03: Preview isolation.** Confirm VITE_SUPABASE_URL and the server-side Supabase credential in Preview belong to an isolated project. Never decrypt, print or commit secrets. If isolation cannot be proven, do not create test orders or enable Preview checkout.
4. **P0-04: migration integrity.** Preserve the verified 11/11 local-to-remote ledger alignment. No reset, repair, reapply or speculative migration.
5. **P0-05: deployment controls.** Confirm Preview deployment pause in Vercel settings before opening a Preview-heavy test cycle. Keep the production deployment untouched during audit work.

P0 acceptance: each security blocker is either corrected through a supported, reviewed and verified change, or explicitly remains a release blocker with owner and evidence. No bypasses.

### P1 — Controlled admin validation

Only after the relevant P0 security and environment gates are closed:
- Authenticate using a legitimate admin credential supplied through a secure channel; never record it.
- Verify GET products/orders and the expected 401 behavior.
- Use an isolated database and explicitly authorized disposable fixtures for product status/price PATCH tests.
- Verify persisted values in Supabase and visible catalog synchronization.
- Verify logout, expired session, invalid token, 5xx handling and concurrent edits.
- Do not use a real customer order or a real commercial price as a test fixture.
- Do not write test values to Production unless the store owner explicitly approves the exact record, value, window and restoration plan.

### P2 — Complete admin product capabilities

Implement in small independently reviewable slices:
1. Categories.
2. Full product create/edit.
3. Option groups and options.
4. Delivery zones and fees.
5. Opening hours/closure rules.
6. Order history pagination and filters.
7. Admin audit log.
8. Concurrency controls and critical-action confirmations.

Each slice needs: data contract, server-side authorization/validation, RLS/grant review, UI loading/empty/error states, unit/integration/E2E tests, accessibility/responsive review, migration/rollback if needed, and explicit acceptance criteria.

### P3 — Commercial confirmation

The store owner must approve:
- Official prices and availability for all products.
- Categories, options, required/min/max selections and additional prices.
- Delivery zones, fees, limits and service conditions.
- Opening hours, closure rules and payment/WhatsApp operating flow.
- Privacy/customer-data handling and the operational acceptance checklist.

The current R$ 14,12 value is test data and must never be represented as an approved market price.

### P4 — Release readiness

Checkout may be considered for release only after:
- P0–P3 accepted with evidence.
- Preview isolation proven and integration tests completed safely.
- Security review covers default ACL, service_role privileges, RPC grants and server-side gates.
- Production Vercel environment retains both checkout gates false until the explicit release window.
- Store owner records explicit commercial and operational approval.
- Final smoke, accessibility, responsive, monitoring and rollback checks pass.
- Both frontend and server-side checkout gates are enabled deliberately in the same approved release procedure.

## 5. Multi-AI review protocol

Every AI reviewer must:
1. Read TURQUIA_AI_CONTEXT.md, PRODUTO.md, ROADMAP.md, this document, AGENTS.md and REGISTRO-OPERACIONAL.md.
2. Inspect current GitHub code/migrations, Supabase state and Vercel deployment/configuration before accepting prior claims.
3. Preserve findings as separate review notes; do not overwrite another agent's report.
4. Classify each claim VERIFIED, PARTIALLY VERIFIED, UNVERIFIED or RECOMMENDATION.
5. Report evidence, file/path or service object, risk, proposed correction, acceptance test and rollback.
6. Explicitly list disagreements with previous reviewers and resolve them with evidence.
7. Make no production data, schema, secret, deployment or commercial change unless the implementation task explicitly authorizes it.

Suggested independent passes:
- Auditor A: frontend, routes, UX, accessibility and catalog/checkout data flow.
- Auditor B: Supabase schema, RLS, grants, functions, default ACL and migration integrity.
- Auditor C: Vercel environments, deployment policy, secrets metadata and deployment budget.
- Integrator: reconcile findings into this plan and ROADMAP without erasing disagreements.
- QA reviewer: verify acceptance tests and evidence after implementation.

## 6. Completion reporting

Every work session must append to documentacao/REGISTRO-OPERACIONAL.md:
- What was inspected and changed.
- What was not changed.
- Exact commit/PR/deployment/migration references when available.
- Tests actually run and results.
- Unverified items and blockers.
- Whether Production or Preview was touched.

Do not close issue #114 or mark TURQUIA ALIGNMENT complete while any P0/P1/P2/P3/P4 acceptance gate remains open.
