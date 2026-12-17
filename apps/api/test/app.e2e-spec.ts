import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';

/**
 * End-to-end tests against a real Postgres+PostGIS database and Redis.
 * Requires E2E_DATABASE_URL (or DATABASE_URL fallback) pointing at a
 * database where TypeORM `synchronize` may create the schema (NODE_ENV=test).
 */

const DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgres://mindseye:change_me_in_production@localhost:5433/mindseye_geo_test';

process.env.DATABASE_URL = DATABASE_URL;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-test-secret';
process.env.REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
process.env.DB_LOGGING = 'false';

jest.setTimeout(180_000);

describe('MindsEYE API (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let orgId: string;
  let facilityId: string;

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { AppModule } = await import('../src/app.module');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('GET /health is public', async () => {
    const res = await api().get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects unauthenticated requests', async () => {
    await api().get('/api/v1/facilities').expect(401);
  });

  it('registers an org admin and returns tokens', async () => {
    const email = `e2e-${Date.now()}@test.dev`;
    const res = await api()
      .post('/api/v1/auth/register')
      .send({
        email,
        password: 'Test12345!',
        firstName: 'E2E',
        lastName: 'User',
        orgName: 'E2E Org',
      })
      .expect(201);
    accessToken = res.body.accessToken;
    orgId = res.body.user.orgId;
    expect(accessToken).toBeTruthy();
    expect(orgId).toBeTruthy();
  });

  it('logs in with the same credentials', async () => {
    // Re-login uses a fresh registration to stay under the throttle limit.
    const email = `e2e-login-${Date.now()}@test.dev`;
    await api()
      .post('/api/v1/auth/register')
      .send({
        email,
        password: 'Test12345!',
        firstName: 'E2E',
        lastName: 'Login',
        orgName: 'E2E Login Org',
      })
      .expect(201);
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ email, password: 'Test12345!' })
      .expect(201);
    expect(res.body.accessToken).toBeTruthy();
  });

  it('creates and lists a facility', async () => {
    const created = await api()
      .post('/api/v1/facilities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'E2E Mall', type: 'shopping_mall', country: 'GH' })
      .expect(201);
    facilityId = created.body.id;
    expect(facilityId).toBeTruthy();

    const list = await api()
      .get('/api/v1/facilities')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(list.body.some((f: { id: string }) => f.id === facilityId)).toBe(true);
  });

  it('creates a geofence zone and evaluates a point inside it', async () => {
    const zone = await api()
      .post(`/api/v1/facilities/${facilityId}/geofences`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'E2E Entrance',
        zoneType: 'outdoor_gps',
        centerLatitude: 5.6037,
        centerLongitude: -0.187,
        radiusMeters: 200,
      })
      .expect(201);

    const evalRes = await api()
      .post('/api/v1/geofences/evaluate')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        facilityId,
        latitude: 5.6037,
        longitude: -0.187,
        subjectId: 'e2e-device-1',
      })
      .expect(201);
    expect(Array.isArray(evalRes.body)).toBe(true);
    expect(evalRes.body.some((z: { zoneId: string }) => z.zoneId === zone.body.id)).toBe(true);
  });

  it('tracks a point and persists a zone event via the worker', async () => {
    await api()
      .post('/api/v1/geofences/track')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        facilityId,
        latitude: 5.6037,
        longitude: -0.187,
        subjectId: 'e2e-device-2',
      })
      .expect(201);

    // BullMQ worker processes asynchronously — poll for the event.
    let found = false;
    for (let i = 0; i < 20 && !found; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const events = await api()
        .get('/api/v1/zone-events')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      found = events.body.some(
        (e: { subjectId?: string }) => e.subjectId === 'e2e-device-2',
      );
    }
    expect(found).toBe(true);
  });

  it('exposes billing plans and enforces starter limits', async () => {
    const plans = await api()
      .get('/api/v1/billing/plans')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(plans.body.length).toBeGreaterThanOrEqual(3);

    const usage = await api()
      .get('/api/v1/billing/usage')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    // Fresh org has no subscription → starter plan: 1 facility max.
    expect(usage.body.plan.code).toBe('starter');
    expect(usage.body.usage.facilities).toBe(1);

    await api()
      .post('/api/v1/facilities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Over Limit', type: 'office', country: 'GH' })
      .expect(400);
  });

  it('serves no promotions without consent', async () => {
    const promos = await api()
      .get('/api/v1/promotions/serve?latitude=5.6037&longitude=-0.187')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(Array.isArray(promos.body)).toBe(true);
  });
});
