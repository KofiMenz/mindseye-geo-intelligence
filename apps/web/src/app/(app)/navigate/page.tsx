'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface NavSpace {
  spaceId: string;
  name: string;
  spaceType: string;
  floorLevel: number | null;
  floorName: string | null;
  buildingName: string | null;
}

interface RouteStep {
  instruction: string;
  edgeType: string;
  distanceMeters: number;
}

interface RouteResult {
  totalDistanceMeters: number;
  steps: RouteStep[];
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

export default function NavigatePage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [spaces, setSpaces] = useState<NavSpace[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [result, setResult] = useState<RouteResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<Facility[]>('/facilities').then((f) => {
      setFacilities(f);
      if (f.length) setFacilityId(f[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!facilityId) return;
    api.get<NavSpace[]>(`/facilities/${facilityId}/nav/spaces`)
      .then(setSpaces)
      .catch(() => setSpaces([]));
    setResult(null);
  }, [facilityId]);

  const findRoute = useCallback(async () => {
    if (!from || !to) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.post<RouteResult>('/nav/route', { fromSpaceId: from, toSpaceId: to }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No route found');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  const spaceLabel = (s: NavSpace) =>
    `${s.name}${s.floorName ? ` — ${s.floorName}` : ''}`;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-950">Indoor Navigation</h2>
        <p className="text-sm text-navy-400">
          Route between spaces using the facility navigation graph (Dijkstra).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-navy-100 bg-white p-5 md:grid-cols-4">
        <select className={input} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <select className={input} value={from} onChange={(e) => setFrom(e.target.value)}>
          <option value="">From…</option>
          {spaces.map((s) => (
            <option key={s.spaceId} value={s.spaceId}>{spaceLabel(s)}</option>
          ))}
        </select>
        <select className={input} value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">To…</option>
          {spaces.map((s) => (
            <option key={s.spaceId} value={s.spaceId}>{spaceLabel(s)}</option>
          ))}
        </select>
        <button
          onClick={() => void findRoute()}
          disabled={loading || !from || !to}
          className="rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50"
        >
          {loading ? 'Routing…' : 'Find route'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {result && (
        <div className="rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <p className="text-sm text-navy-500">
            Total distance: <span className="font-bold text-navy-950">{result.totalDistanceMeters} m</span>
            {' · '}{result.steps.length} steps
          </p>
          <ol className="mt-4 space-y-3">
            {result.steps.map((s, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  s.edgeType === 'start' ? 'bg-navy-950 text-white'
                  : s.edgeType === 'arrive' ? 'bg-teal text-white'
                  : 'bg-geo/10 text-geo'
                }`}>
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-navy-950">{s.instruction}</p>
                  {s.distanceMeters > 0 && (
                    <p className="text-xs text-navy-400">{s.distanceMeters} m</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
