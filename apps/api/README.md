# MindsEYE Geo Intelligence — API

NestJS modular monolith backend. Multi-tenant SaaS API for indoor/outdoor
geofencing, navigation and location intelligence.

## Stack

- NestJS 10 + TypeScript
- PostgreSQL 16 + PostGIS (via TypeORM)
- Redis + BullMQ (background jobs)
- Socket.IO WebSocket gateway (`/events` namespace, org-scoped rooms)
- JWT access tokens + rotating refresh tokens (bcrypt-hashed at rest)

## Modules

| Module       | Responsibility                                                        |
| ------------ | --------------------------------------------------------------------- |
| `auth`       | Register (creates org + org_admin), login, refresh, logout, `/me`, consent records |
| `orgs`       | Organisation profile + tenant-scoped user management (invite, activate/deactivate) |
| `facilities` | Facility → Building → Floor → Space hierarchy, tenant-scoped CRUD     |
| `geofences`  | Zone CRUD + PostGIS `ST_DWithin` evaluation (circular outdoor zones) + zone events |
| `positioning`| QR/BLE/Wi-Fi/UWB beacon registry, sighting ingestion, QR check-in, fingerprinting MVP |
| `navigation` | `nav_edges` graph over spaces + Dijkstra routing (indoor + outdoor estimate) |
| `parking`    | Bays, vehicles, sessions (auto bay-assign, hourly fee calc), payment records |
| `visitors`   | Visitor pre-registration, QR passes, check-in/out lifecycle         |
| `staff`      | Staff profiles + consent-based attendance check-in/out (Act 843)    |
| `assets`     | Asset registry, location pings, status/custody changes, event trail |
| `commerce`   | Mall tenants (units, leases) + facility events/exhibitions          |
| `security`   | Incidents + notes, emergency alerts, restricted-zone auto-incidents  |
| `analytics`  | Footfall buckets, crowd occupancy/risk, dwell times, CSV export      |
| `billing`    | Subscription plans, org subscriptions, invoices, usage vs limits     |
| `enterprise` | Hashed API keys (scopes/expiry/rotate) + `x-api-key` whoami          |
| `promotions` | Location-based promos, consent-gated serving, engagement events      |
| `audit`      | Immutable audit log per organisation                                 |
| `health`     | Liveness probe                                                        |
| `queue`      | BullMQ queues: `geofence-events`, `notifications`, `analytics`, `email` |
| `events`     | Socket.IO gateway broadcasting to `org:<id>` rooms                    |

## Tenant isolation

Every tenant-owned entity carries `orgId`. All queries are filtered by the
`orgId` embedded in the JWT — there is no cross-tenant read path. Platform
administrators (future) will use a separate guard.

**Machine auth:** any endpoint also accepts an `x-api-key` header instead of
a Bearer token. The key's `scopes` are enforced as permissions, so a key with
`["analytics:read"]` can call analytics endpoints but gets 403 elsewhere.
Manage keys via `/enterprise/keys`; introspect with `GET /enterprise/whoami`.

## Privacy (Ghana Data Protection Act 2012 — Act 843)

- `POST /auth/consent` records explicit, versioned consent per purpose
  (e.g. `location_tracking`, `footfall_analytics`, `marketing`).
- Location features must check consent before processing. Covert tracking
  is not implemented anywhere in the platform.

## Scripts

```bash
npm run start:dev      # ts-node (tsx/esbuild can't emit NestJS decorator metadata)
npm run build          # tsc → dist/
npm test               # jest unit tests
npm run migration:run  # apply TypeORM migrations
npm run migration:generate src/migrations/<Name>  # diff entities → migration
```

## Environment

See root `.env.example`. Required: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`.

## API surface (prefix `/api/v1`)

- `POST /auth/register|login|refresh|logout`, `GET /auth/me`, `POST /auth/consent`
- `GET|PATCH /org`, `GET|POST /org/users`, `PATCH /org/users/:id/status`
- `GET|POST /facilities`, `GET|PATCH /facilities/:id`
- `GET|POST /facilities/:fid/buildings`, `PATCH .../buildings/:id`
- `GET|POST /facilities/:fid/buildings/:bid/floors`, `PATCH .../floors/:id`
- `GET|POST /floors/:floorId/spaces`, `POST /floors/:floorId/spaces/bulk`, `PATCH .../spaces/:id`
- `GET /geofences`, `GET|PATCH|DELETE /geofences/:id`
- `POST /facilities/:fid/geofences`
- `POST /geofences/evaluate`, `POST /geofences/evaluate/batch` (sync PostGIS evaluation)
- `POST /geofences/track`, `POST /geofences/track/batch` (async: enter/exit detection → ZoneEvent → WebSocket broadcast)
- `POST /geofences/:id/events`
- `GET /zone-events`
- `GET|POST /facilities/:fid/beacons`, `PATCH|DELETE /beacons/:id` (QR/BLE/Wi-Fi/UWB anchors)
- `POST /positioning/report` (batch beacon sightings → zone resolution → events)
- `POST /positioning/qr-checkin`, `GET /positioning/events`
- `POST /nav/route`, `POST /nav/route/outdoor`
- `GET /facilities/:fid/nav/spaces|edges`
- `GET|POST /facilities/:fid/parking/bays`, `GET /facilities/:fid/parking/availability`
- `GET|POST /parking/vehicles`
- `POST /parking/sessions/start`, `POST /parking/sessions/:id/end`, `GET /parking/sessions`
- `GET|POST /visitors`, `PATCH /visitors/:id`, `POST /visitors/:id/check-in|check-out|cancel`, `POST /visitors/check-in-qr`
- `GET /staff`, `GET|PUT /staff/:userId/profile`, `GET /staff/:userId/attendance-consent`
- `POST /attendance/check-in|check-out`, `GET /attendance`
- `GET|POST /assets`, `PATCH /assets/:id`, `GET /assets/:id/events`, `POST /assets/:id/location|status`
- `GET|POST /tenants`, `PATCH /tenants/:id`
- `GET|POST /events`, `PATCH /events/:id`, `GET|POST /events/:id/exhibitors`, `PATCH /events/:eid/exhibitors/:xid`
- `GET|POST /incidents`, `PATCH /incidents/:id`, `POST /incidents/:id/notes`
- `GET|POST /alerts`, `POST /alerts/:id/resolve`
- `GET /analytics/summary`, `GET /analytics/footfall`, `GET /analytics/crowd`, `GET /analytics/dwell`, `GET /analytics/footfall/export` (CSV)
- `GET /billing/plans|subscription|invoices|usage`, `POST /billing/subscribe|cancel`, `POST /billing/invoices/:id/pay`
- `GET|POST /enterprise/keys`, `DELETE /enterprise/keys/:id`, `POST /enterprise/keys/:id/rotate`, `GET /enterprise/whoami` (x-api-key auth)
- `GET|POST /promotions`, `PATCH /promotions/:id`, `GET /promotions/serve`, `POST /promotions/:id/events`, `GET /promotions/:id/stats`
- `GET /audit-logs` (requires `audit:read`)
- `GET /health`
