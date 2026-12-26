#!/usr/bin/env node
/**
 * Lightweight load demo for the geofence tracking pipeline.
 * Hits POST /api/v1/geofences/track with concurrent workers and reports
 * throughput/latency. Requires the API running and a valid token.
 *
 *   API_URL=http://localhost:4200 TOKEN=<jwt> node scripts/load-test.mjs [requests] [concurrency]
 *
 * Default: 500 requests, 25 concurrent. Simulated integration — not a
 * substitute for k6/artillery in CI.
 */
const API = process.env.API_URL ?? 'http://localhost:4200';
const TOKEN = process.env.TOKEN;
const TOTAL = Number(process.argv[2] ?? 500);
const CONCURRENCY = Number(process.argv[3] ?? 25);

if (!TOKEN) {
  console.error('Set TOKEN=<accessToken> (login via POST /api/v1/auth/login)');
  process.exit(1);
}

// Deterministic pseudo-random points around Accra Mall.
let seed = 42;
const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

async function one(i) {
  const lat = 5.6037 + (rand() - 0.5) * 0.004;
  const lng = -0.187 + (rand() - 0.5) * 0.004;
  const t0 = performance.now();
  const res = await fetch(`${API}/api/v1/geofences/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({
      subjectId: `load-${i % 50}`,
      latitude: lat,
      longitude: lng,
    }),
  });
  return { ms: performance.now() - t0, ok: res.ok };
}

const t0 = performance.now();
const results = [];
let next = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (next < TOTAL) {
      const i = next++;
      results.push(await one(i));
    }
  }),
);
const elapsed = (performance.now() - t0) / 1000;
const ok = results.filter((r) => r.ok).length;
const lat = results.map((r) => r.ms).sort((a, b) => a - b);
const p = (q) => lat[Math.floor(lat.length * q)].toFixed(0);
console.log(`requests: ${TOTAL} | ok: ${ok} | fail: ${TOTAL - ok}`);
console.log(`throughput: ${(TOTAL / elapsed).toFixed(1)} req/s over ${elapsed.toFixed(1)}s`);
console.log(`latency ms — p50: ${p(0.5)} p95: ${p(0.95)} p99: ${p(0.99)} max: ${lat.at(-1).toFixed(0)}`);
