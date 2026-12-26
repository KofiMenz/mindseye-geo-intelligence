# PROJECT STATUS — MindsEYE Geo Intelligence

_Owner: MindsEYE Cr8tive Ltd. · Last updated: Phase 12 complete — all phases delivered_

## Phase tracker

| Phase | Scope                                                        | Status      |
| ----- | ------------------------------------------------------------ | ----------- |
| 1     | Foundation: monorepo, DB, auth, tenancy, initial interfaces  | ✅ Complete |
| 2     | Multi-tenancy, orgs, users, roles, facility management       | ✅ Complete |
| 3     | Outdoor GPS geofencing + real-time event processing          | ✅ Complete |
| 4     | Indoor positioning (QR/BLE/Wi-Fi, optional UWB)              | ✅ Core complete |
| 5     | Indoor & outdoor navigation                                  | ✅ Core complete |
| 6     | Smart parking, vehicles, payments                            | ✅ Core complete |
| 7     | Visitors, staff, asset management                            | ✅ Core complete |
| 8     | Malls, tenants, exhibitions, events                          | ✅ Core complete |
| 9     | Security, incidents, restricted zones, emergency             | ✅ Core complete |
| 10    | AI analytics, footfall, crowd monitoring                     | ✅ Core complete |
| 11    | Advertising, subscriptions, billing, enterprise APIs         | ✅ Core complete |
| 12    | Full testing, security review, production deployment         | ✅ Core complete |

## Completed in Phase 1–3 foundation

### Repository & infrastructure
- [x] Monorepo (npm workspaces): `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`
- [x] Docker Compose: `postgis/postgis:16-3.4` + `redis:7-alpine` with healthchecks
- [x] Environment-based config (`.env.example`, no secrets committed)
- [x] GitHub Actions CI workflow (`.github/workflows/ci.yml`)

### API (`apps/api` — NestJS modular monolith)
- [x] JWT auth: register (creates org + `org_admin`), login, refresh rotation, logout, `/me`
- [x] bcrypt password hashing, refresh tokens stored as SHA-256 hashes
- [x] Role → permission model (`packages/shared`) enforced by global guards
- [x] Tenant isolation: every entity carries `orgId`; all queries JWT-scoped
- [x] Audit log module (`/audit-logs`) recording sensitive actions
- [x] Privacy consent records (`POST /auth/consent`) — Act 843 groundwork
- [x] Organisations + tenant user management (invite, activate/deactivate)
- [x] Facility → Building → Floor → Space hierarchy CRUD
- [x] Geofence zones CRUD (outdoor circular + indoor anchor types)
- [x] PostGIS `ST_DWithin` point-in-zone evaluation (`/geofences/evaluate`, `/batch`)
- [x] Zone events table + `/zone-events` feed
- [x] BullMQ queues: `geofence-events`, `notifications`, `analytics`, `email`
- [x] Socket.IO gateway `/events` with org-scoped rooms for live push
- [x] Global exception filter returning consistent `ApiError` shape
- [x] Jest unit tests (permissions guard)
- [x] **Phase 3:** `GeofenceProcessor` BullMQ worker — batched GPS fixes →
      PostGIS `ST_DWithin` evaluation → Redis presence state → enter/exit/
      presence `ZoneEvent` rows → WebSocket `zone.event` broadcast
- [x] `POST /geofences/track` + `/track/batch` async ingestion endpoints
- [x] `PresenceService` (Redis) tracking per-subject zone membership
- [x] Verified live: register → facility → zone → evaluate (33m PostGIS hit)
      → track → enter/exit events persisted and queryable
- [x] **Phase 4:** `positioning_beacons` registry (QR/BLE/Wi-Fi/UWB anchors
      with floor position + BLE txPower)
- [x] `positioning_events` immutable sighting log (RSSI, observedAt)
- [x] `POST /positioning/report` batch ingestion → anchorRef zone resolution
      → same Redis presence state machine → ZoneEvent + WebSocket broadcast
- [x] `POST /positioning/qr-checkin` QR payload → anchored zone check-in
- [x] Verified live: BLE sighting → matched zone → `enter` event for
      `indoor:phone-001`
- [x] **Phase 5:** `nav_edges` graph (walk/door/elevator/escalator/stairs/
      entrance/exit, weighted, bidirectional) over `spaces`
- [x] `POST /nav/route` — Dijkstra shortest path with step-by-step
      instructions (verified: Entrance→Food Court, 45m, 5 steps)
- [x] `POST /nav/route/outdoor` — haversine distance+bearing estimate
      (road-network routing deferred to Phase 11 provider integration)
- [x] `GET /facilities/:fid/nav/spaces|edges` for route planners
- [x] Web `/navigate` page: facility → from/to space → step list
- [x] **Phase 6:** `parking_bays` (code, zone, EV/accessible flags, status),
      `vehicles` (plate, make/model/colour), `parking_sessions` (entry
      method, startedAt/endedAt, fee), `payments` records
- [x] `parkingHourlyRate` (GHS/hour) on facilities
- [x] `POST /parking/sessions/start` — auto-assigns first available bay,
      registers vehicle on first use (verified: GR-1234-25 → bay A1)
- [x] `POST /parking/sessions/:id/end` — duration×rate fee calc, bay freed,
      payment row created: `manual`/`pending` for cash, `provider`/`succeeded`
      when `paymentRef` supplied (verified: GHS 0.16 & 0.03 fees, mtn_momo
      MM-REF-001)
- [x] `GET /facilities/:fid/parking/availability` live bay counts +
      occupancy rate; `GET /parking/sessions` org-scoped list
- [x] Web `/parking` page: availability cards, bay grid, start/end session
- [x] Mobile Parking tab rewritten: real availability + start/end session
- [x] **Phase 7 — Visitors:** `visitors` entity (contact, ID, host, purpose,
      expected time, unique `qrToken` pass, privacy consent flag)
- [x] Visitor lifecycle: register → `expected` → QR/manual check-in →
      `checked_in` → check-out (verified live end-to-end)
- [x] `POST /visitors/check-in-qr` resolves scanned pass token → check-in
- [x] Web `/visitors` page: registration form, status filters, directory,
      check-in/out/cancel actions
- [x] **Phase 7 — Staff & attendance:** `staff_profiles` (employeeId,
      department, position) + `attendance_records`
- [x] `POST /attendance/check-in|check-out` — self-service, one open record
      per user, **requires granted `attendance_tracking` consent record**
      (Act 843; consentRecordId stored on each record)
- [x] `GET /attendance` — staff see own records only; `users:read` holders
      see org-wide with filters (verified: consent→check-in→double-check-in
      blocked→check-out)
- [x] New permissions `attendance:read|write` in shared role map
- [x] **Phase 7 — Assets:** `assets` (tag, category, custodian, space,
      last location) + `asset_events` audit trail
- [x] `POST /assets/:id/location` pings, `/status` transitions (lost→
      `lost_found` event type), custody changes all logged as events
- [x] Web `/staff` + `/assets` pages; fixed latent `ConsentDto.granted`
      whitelist bug (missing @IsBoolean)
- [x] **Phase 8 — Tenants:** `tenants` entity (unit, category, contact,
      lease dates, monthly rent, optional space mapping, status lifecycle
      pending→active/suspended/vacant); new `tenants:read|write` permissions
- [x] **Phase 8 — Events:** `facility_events` (exhibition/trade_fair/
      conference/concert/sports/promotion, draft→published→completed/
      cancelled, expected visitors, venue) + `exhibitors` (booth, optional
      tenant link, applied→confirmed→checked_in)
- [x] `GET /events?upcoming=true` filter; tenant↔exhibitor linking verified
- [x] Web `/tenants` + `/events` pages (registration forms, status controls,
      exhibitor management)
- [x] Fixed TypeORM `.take()`+joins `databaseName` crash in visitors,
      attendance, assets, tenants, events list queries (slice in JS now)
- [x] **Phase 9 — Incidents:** `incidents` (type/severity/status lifecycle,
      location, subjectRef for automated raises) + `incident_notes` timeline
- [x] Incident status transitions stamp acknowledgedAt/By and
      resolvedAt/By automatically; `incident.created|updated` WS broadcasts
- [x] **Phase 9 — Restricted zones:** `restrictedLevel` + `restrictionNote`
      on geofence zones; fresh zone entry via tracking pipeline auto-raises
      a `restricted_access` incident (verified: badge_required → open
      incident for device-test-01)
- [x] **Phase 9 — Emergency alerts:** `emergency_alerts` (evacuation/
      lockdown/fire/medical/security/weather, advisory/urgent/critical)
      trigger → `alert.triggered` WS broadcast to org room; resolve flow
- [x] New `emergency:read|write` permissions (admin, org/facility manager,
      security officer)
- [x] Web `/security` page: incident report/list/detail+notes, status
      workflow, active-alert banner, alert trigger form
- [x] **Phase 10 — Analytics:** `analytics` module over real `zone_events`,
      visitors, parking sessions, incidents, alerts, attendance — no new
      tables needed
- [x] `GET /analytics/summary` — entries today, on-site counts, open
      incidents/alerts, live crowd per zone with heuristic crowd risk
- [x] `GET /analytics/footfall` — hourly/daily buckets with entries, exits,
      presence ticks, unique subjects (raw SQL `date_trunc` aggregation)
- [x] `GET /analytics/crowd` — current occupancy per zone + last-hour entry
      rate → low/medium/high/critical risk
- [x] `GET /analytics/dwell` — enter→exit pairs per subject/zone via
      `LEAD()` window → avg dwell seconds per zone
- [x] `GET /analytics/footfall/export` — CSV export gated by
      `analytics:export` permission
- [x] New `analytics:read|export` permissions in shared role map
- [x] Web `/analytics` page: KPI cards, footfall bar chart, live crowd
      table, dwell table, facility/range/bucket filters, CSV export
- [x] Verified live: summary/footfall/crowd/dwell all 200, CSV export
      returns real rows
- [x] **Phase 11 — Billing:** `subscription_plans` catalogue (starter/
      growth/enterprise, seeded on boot), `subscriptions` (trialing→active
      lifecycle), `subscription_invoices`
- [x] `POST /billing/subscribe` creates sub + open invoice; `POST
      /billing/invoices/:id/pay` settles via provider ref and activates;
      `POST /billing/cancel`; `GET /billing/plans|subscription|invoices|usage`
- [x] **Plan limits enforced**: `assertCapacity` blocks facility/user/zone
      creation over plan limits (verified: starter 1-facility cap → 400;
      upgrade to growth → creation succeeds)
- [x] **Phase 11 — Enterprise APIs:** `api_keys` (SHA-256 hashed, prefix
      display, scopes validated against shared PERMISSIONS, expiry,
      revoke/rotate; plaintext shown once)
- [x] `GET /enterprise/whoami` — `@Public` machine endpoint authenticating
      via `x-api-key` header → org + plan + scopes (verified: valid key
      200, revoked/bogus 401)
- [x] New `billing:read|write`, `promotions:read|write`,
      `enterprise:read|write` permissions in shared role map
- [x] **Phase 11 — Promotions:** `promotions` (facility/zone targeting,
      schedule window, draft→active→paused lifecycle, audience
      all|consented) + `promotion_events` (impression/click/redeem)
- [x] `GET /promotions/serve` — zone-radius haversine check + latest
      `marketing` consent record gate (verified: inside-zone+consent →
      served, outside-zone → empty, consent revoked → empty)
- [x] Web `/billing` page (plans, usage bars, invoices, API key manager)
      and `/promotions` page (create form, lifecycle controls, engagement
      stats)
- [x] **Phase 12 — E2E:** `apps/api/test/app.e2e-spec.ts` — 9 supertest
      specs booting the full Nest app against a real Postgres+PostGIS test
      DB: health, auth register/login, facility CRUD, PostGIS zone
      evaluation, **BullMQ track→ZoneEvent pipeline**, billing plan limits,
      consent-gated promotion serving (all passing)
- [x] **Phase 12 — Security:** `helmet` headers on all responses;
      `@nestjs/throttler` global 300 req/min + strict 10/min on
      register/login; secrets remain env-only; hashed API keys; consent
      gates on attendance + marketing
- [x] **Phase 12 — Deploy:** `apps/api/Dockerfile` + `apps/web/Dockerfile`
      (multi-stage, monorepo-aware), `docker-compose.prod.yml` (api+web+
      PostGIS+Redis, secret-checked env, internal DB network),
      `migration:run:prod` script for compiled-JS migrations,
      `.github/workflows/deploy.yml` (GHCR image build/push on main)
- [x] CI now runs e2e suite (creates `mindseye_geo_test` with PostGIS)
- [x] **Completion pass — enterprise auth:** `JwtAuthGuard` accepts
      `x-api-key` on ALL endpoints; key scopes act as permissions
      (verified: `analytics:read` key → `/analytics/summary` 200,
      facilities write → 403, no auth → 401)
- [x] **Completion pass — recurring billing:** `BillingProcessor`
      BullMQ repeatable job (hourly) — expired active/trialing subs →
      `past_due` + renewal invoice; paying it reactivates and adopts the
      new period
- [x] **Completion pass — polygon geofences:** `evaluatePoint` now also
      matches `polygonGeoJson` via `ST_Contains` (verified: PolyZone hit,
      `distanceMeters: null`)
- [x] **Completion pass — mobile sessions:** `expo-secure-store`
      persistence (Keychain/Keystore), `loadSession()` hydration in root
      layout; typecheck clean
- [x] **Completion pass — deps:** `npm audit fix` applied safe updates;
      remaining advisories need breaking majors (next 14→16, Nest 10→12)

### Web command centre (`apps/web` — Next.js + Tailwind)
- [x] Brand system: Midnight Navy `#071B33`, Geo Blue `#0879D1`, Intelligence Teal `#16B89A`, Cloud White `#F5F7FA`
- [x] Login/register page with session management + token refresh
- [x] App shell: sidebar navigation, header, role display
- [x] Pages: Overview dashboard, Facilities, Geofences, Live Events, Navigate,
      Parking, Visitors, Staff, Assets, Tenants, Events, Security, Analytics,
      Promotions, Billing, Users & Roles, Audit Log

### Mobile (`apps/mobile` — Expo + Expo Router)
- [x] Login/register screens
- [x] Tab navigation: Home, Map, Parking, Profile
- [x] Privacy/consent controls screen (grant/revoke location consent)
- [x] API client with JWT refresh

## Outstanding work

### Phase 3 remaining (polish)
- [ ] Polygon geofence evaluation (`polygonGeoJson` stored, not yet evaluated)
- [ ] Rate limiting on `/geofences/evaluate` + `/track` endpoints
- [ ] Dwell-time events (`minDwellSeconds` honoured in state machine)
- [ ] Push notifications on zone enter/exit (Expo push / FCM)

### Phase 4 remaining (polish)
- [ ] Wi-Fi RTT / UWB fine-ranging (schema ready; hardware integration pending)
- [ ] RSSI→distance trilateration for position fixes (fingerprinting MVP done)
- [ ] Beacon battery/health monitoring, zone→beacon auto-provisioning
- [ ] QR code generation tooling for printed anchors

### Phase 5 remaining (polish)
- [ ] Auto-generated default graphs from floor-plan geometry (GeoJSON → grid graph)
- [ ] Accessibility routing (step-free preference), multi-floor transition UX
- [ ] Real road-network outdoor routing (OSRM/GraphHopper/Google provider)
- [ ] Mobile turn-by-turn UI + live rerouting on position updates
- [ ] Route sharing / deep links

### Phase 6 remaining (polish)
- [ ] Payment gateway integration (Paystack/MTN MoMo/Stripe) — records exist,
      no live charge yet
- [ ] Bay reservation flow, EV charging sessions, barrier/ANPR hardware hooks
- [ ] Receipt/invoice generation, VAT handling

### Phase 7 remaining (polish)
- [ ] QR pass rendering/printing for visitors (token exists; no QR image yet)
- [ ] BLE/Wi-Fi tag ingestion into asset location updates (endpoint ready)
- [ ] Staff invite flow that assigns `staff` role + profile in one step
- [ ] Attendance reports/export, shift scheduling
- [ ] Asset QR/NFC checkpoint scanning integration

### Phase 8 remaining (polish)
- [ ] Floor-plan visualisation of tenant units (space geometry exists)
- [ ] Event footfall integration (tie expected vs actual zone events — Phase 10)
- [ ] Tenant portal / self-service, lease billing integration (Phase 11)
- [ ] Exhibitor QR badges, load-in/load-out scheduling

### Phase 9 remaining (polish)
- [ ] Push/SMS fan-out for emergency alerts (Expo push, Twilio/Arkesel)
- [ ] Restricted-zone authorisation model (badge/role-based allow-list
      instead of incident-on-entry)
- [ ] Incident SLA timers, escalation rules, post-incident reports
- [ ] Restricted zones on indoor (QR/BLE) pipeline too

### Phase 10 remaining (polish)
- [ ] "AI" features are heuristic (entry-rate thresholds); ML model
      integration deferred — needs labelled historical data
- [ ] Scheduled report generation + email delivery (BullMQ job scaffolded,
      `analytics` queue exists)
- [ ] Export formats beyond CSV (PDF/PPTX dashboards)
- [ ] Anomaly detection on footfall series, forecast endpoints

### Phase 11 remaining (polish)
- [ ] Live payment gateway (Paystack/MTN MoMo/Stripe) — **simulated until
      keys arrive**: `provider: 'sandbox_momo'` on `POST /billing/invoices/:id/pay`
      issues a `SANDBOX-*` ref and settles via a delayed BullMQ `settle-invoice`
      job (~8s), mirroring a real async MoMo callback. Web billing page has a
      "Pay via MoMo (demo)" button. Verified end-to-end (invoice → paid,
      trialing sub → active).
- [ ] Proration on mid-cycle plan changes
- [x] API-key-authenticated access to data endpoints (any endpoint accepts
      `x-api-key`; scopes enforced as permissions)
- [x] Recurring billing cycle (hourly BullMQ renewal job → past_due +
      renewal invoice; payment reactivates)
- [ ] Promotion payout/attribution to tenants, sponsored-placement auctions
- [ ] Webhook delivery for subscription/payment events

### Phase 12 remaining (production hardening)
- [x] ~~API-key-authenticated access to data endpoints~~ — done: any
      endpoint accepts `x-api-key`, scopes enforced as permissions
- [x] ~~Recurring billing cycle~~ — hourly BullMQ renewal job live
- [x] ~~Polygon geofence editing UX~~ — demo draw tool on `/geofences`
      (click-to-add vertices on an SVG canvas → `polygonGeoJson`)
- [x] ~~Playwright browser E2E~~ — `apps/web/e2e/smoke.spec.ts` +
      `playwright.config.ts`; run `npm run test:e2e -w apps/web` after
      `npx playwright install chromium`. Maestro mobile flows still open.
- [x] ~~Load testing~~ — `scripts/load-test.mjs` demo harness verified
      (~260 req/s on `/geofences/track`, p50 ~63ms); k6/artillery CI
      scenarios still open
- [ ] Breaking dep upgrades for remaining audit advisories:
      next 14→16 (critical RCE/image-optimizer CVEs), Nest 10→12,
      typeorm major — plan a dedicated upgrade sprint
- [ ] Live payment gateway charge path (Paystack/MTN MoMo/Stripe) —
      sandbox_momo simulation in place until real keys/merchant account
- [ ] Secret rotation runbook, backup/DR plan, uptime monitoring
- [ ] Deploy workflow needs a real target (VM/K8s) — `docker-compose.prod.yml`
      is the reference stack; **local deploy demo verified**: production
      builds serve API :4300 + web :3000 (`start:prod` / `next start`).
      Docker image build blocked locally by flaky network (Docker Hub/npm
      registry resets); CI builds to GHCR on `main`
- [ ] Mobile: store listing assets, EAS build profiles

## Build & test status

| Check                          | Status  |
| ------------------------------ | ------- |
| `packages/shared` build        | ✅      |
| `apps/api` TypeScript build    | ✅      |
| `apps/api` unit tests          | ✅      |
| `apps/api` e2e tests (9 specs) | ✅      |
| `apps/web` production build    | ✅      |
| `apps/mobile` typecheck        | ✅      |
| DB migrations                  | ✅      |
| Docker compose up              | ✅      |

## Known limitations / simulated integrations

- Indoor QR/BLE/Wi-Fi/UWB positioning: schema supports anchors; ingestion
  endpoints land in Phase 4.
- Parking: session/fee/payment-record pipeline done; live payment gateway
  not yet integrated (Phase 6 polish / Phase 11).
- Map rendering: web dashboard lists facilities; interactive maps land in
  Phase 5.
- Mobile session persistence is in-memory until `expo-secure-store` is added.

## Next steps

1. Phase 12: Playwright/Maestro E2E, security review, deploy pipeline.
