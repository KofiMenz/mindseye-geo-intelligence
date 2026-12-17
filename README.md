# MindsEYE Geo Intelligence

**See spaces. Understand movement. Manage intelligently.**

Multi-tenant indoor & outdoor geofencing, navigation and location intelligence
platform by **MindsEYE Cr8tive Ltd.**

Serves shopping malls, car parks, hospitals, universities, airports, hotels,
stadiums, trade fair centres, warehouses and industrial facilities.

## Platforms

| App        | Path          | Stack                                             |
| ---------- | ------------- | ------------------------------------------------- |
| API        | `apps/api`    | NestJS, TypeORM, PostgreSQL + PostGIS, Redis, BullMQ, Socket.IO |
| Web        | `apps/web`    | Next.js 14, TypeScript, Tailwind CSS              |
| Mobile     | `apps/mobile` | Expo, React Native, TypeScript, Expo Router       |
| Shared     | `packages/shared` | Brand constants, roles, permissions, DTO types |

## Quick start

```bash
cp .env.example .env          # then edit secrets
docker compose up -d          # Postgres+PostGIS and Redis
npm install
npm run build -w packages/shared
npm run migration:run -w apps/api   # apply DB migrations
npm run dev:api               # API on :4000
npm run dev:web               # Web on :3000
npm run dev:mobile            # Expo dev server
```

Open http://localhost:3000 and register an organisation — you become
`org_admin` with full permissions.

## Architecture

Modular monolith. Clean module boundaries in `apps/api/src/modules/*` for
future service extraction. Every tenant-owned row carries `orgId` and all
queries are scoped by the `orgId` claim in the JWT.

### Roles & permissions

Roles (`org_admin`, `org_manager`, `facility_manager`, `security_officer`,
`analyst`, `staff`, `visitor`, `platform_admin`) map to permission sets in
`packages/shared`. Enforced by `JwtAuthGuard` + `PermissionsGuard`.

### Privacy — Ghana Data Protection Act 2012 (Act 843)

- Explicit, versioned consent records via `POST /auth/consent`.
- Location tracking requires consent; revocation is immediate.
- No covert tracking anywhere in the platform.
- Audit logs capture sensitive administrative actions per tenant.

## Development phases

See `PROJECT_STATUS.md` for the live phase tracker.

## License

Proprietary — © MindsEYE Cr8tive Ltd.
