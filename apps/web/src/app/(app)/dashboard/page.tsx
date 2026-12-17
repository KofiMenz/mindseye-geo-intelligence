'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Org {
  id: string;
  name: string;
  slug: string;
  plan: string;
}

interface Facility {
  id: string;
  name: string;
  type: string;
}

export default function DashboardPage() {
  const [org, setOrg] = useState<Org | null>(null);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [health, setHealth] = useState<string>('checking…');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [o, f] = await Promise.all([
          api.get<Org>('/org'),
          api.get<Facility[]>('/facilities'),
        ]);
        setOrg(o);
        setFacilities(f);
        const h = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4200'}/api/v1/health`,
        );
        setHealth(h.ok ? 'API online' : 'API degraded');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      }
    })();
  }, []);

  const cards = [
    { label: 'Organisation', value: org?.name ?? '—', sub: org ? `${org.plan} plan` : '' },
    { label: 'Facilities', value: String(facilities.length), sub: 'registered sites' },
    { label: 'API status', value: health, sub: 'backend connectivity' },
    { label: 'Module status', value: 'Phase 1', sub: 'foundation live' },
  ];

  return (
    <div className="space-y-8">
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">
              {c.label}
            </p>
            <p className="mt-2 truncate text-xl font-bold text-navy-950">{c.value}</p>
            <p className="mt-1 text-xs text-navy-400">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-bold text-navy-950">Facilities</h2>
          {facilities.length === 0 ? (
            <p className="mt-4 text-sm text-navy-400">
              No facilities yet. Create your first facility to start mapping spaces and geofences.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-navy-100">
              {facilities.map((f) => (
                <li key={f.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-navy-950">{f.name}</p>
                    <p className="text-xs text-navy-400">{f.type.replace(/_/g, ' ')}</p>
                  </div>
                  <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-medium text-teal-dark">
                    Active
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl bg-navy-950 p-6 text-white shadow-sm">
          <h2 className="text-sm font-bold">Platform roadmap</h2>
          <ul className="mt-4 space-y-3 text-xs text-navy-200">
            <li className="flex gap-2"><span className="text-teal">✓</span> Phase 1 — Foundation, auth, tenancy</li>
            <li className="flex gap-2"><span className="text-teal">✓</span> Phase 2 — Organisations, roles, facilities</li>
            <li className="flex gap-2"><span className="text-navy-400">○</span> Phase 3 — Outdoor GPS geofencing</li>
            <li className="flex gap-2"><span className="text-navy-400">○</span> Phase 4 — Indoor QR/BLE/Wi-Fi positioning</li>
            <li className="flex gap-2"><span className="text-navy-400">○</span> Phase 5+ — Navigation, parking, analytics…</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
