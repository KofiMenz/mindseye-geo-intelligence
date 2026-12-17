'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, getSession } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Summary {
  zoneEntriesToday: number;
  visitorsOnSite: number;
  activeParkingSessions: number;
  openIncidents: number;
  activeAlerts: number;
  staffCurrentlyCheckedIn: number;
  estimatedOccupancy: number;
  zones: { zoneId: string; zoneName: string; currentOccupancy: number; entriesLastHour: number; crowdRisk: string }[];
}

interface FootfallRow {
  zoneId: string;
  zoneName: string;
  facilityId: string;
  bucket: string;
  entries: number;
  exits: number;
  presence_ticks: number;
  unique_subjects: number;
}

interface DwellRow {
  zoneId: string;
  zoneName: string;
  completed_visits: number;
  avg_dwell_seconds: number;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const RISK_STYLE: Record<string, string> = {
  low: 'bg-teal/10 text-teal-dark',
  medium: 'bg-amber-50 text-amber-600',
  high: 'bg-orange-50 text-orange-600',
  critical: 'bg-red-50 text-red-600',
};

function isoDaysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export default function AnalyticsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [footfall, setFootfall] = useState<FootfallRow[]>([]);
  const [dwell, setDwell] = useState<DwellRow[]>([]);
  const [range, setRange] = useState('7');
  const [bucket, setBucket] = useState<'hour' | 'day'>('day');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const qs = facilityId ? `facilityId=${facilityId}&` : '';
      const from = encodeURIComponent(isoDaysAgo(Number(range)));
      const to = encodeURIComponent(new Date().toISOString());
      const [s, f, d] = await Promise.all([
        api.get<Summary>('/analytics/summary'),
        api.get<FootfallRow[]>(`/analytics/footfall?${qs}from=${from}&to=${to}&bucket=${bucket}`),
        api.get<DwellRow[]>(`/analytics/dwell?${qs}from=${from}&to=${to}`),
      ]);
      setSummary(s);
      setFootfall(f);
      setDwell(d);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    }
  }, [facilityId, range, bucket]);

  useEffect(() => {
    api.get<Facility[]>('/facilities').then((f) => {
      setFacilities(f);
      if (f.length) setFacilityId(f[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 60000);
    return () => clearInterval(t);
  }, [load]);

  const exportCsv = async () => {
    const session = getSession();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4200';
    const qs = `${facilityId ? `facilityId=${facilityId}&` : ''}bucket=${bucket}`;
    const res = await fetch(`${apiUrl}/api/v1/analytics/footfall/export?${qs}`, {
      headers: { Authorization: `Bearer ${session?.accessToken ?? ''}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'footfall.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Aggregate footfall rows into per-bucket totals for the bar chart.
  const chart = (() => {
    const byBucket = new Map<string, number>();
    for (const r of footfall) {
      const key = bucket === 'day' ? r.bucket.slice(0, 10) : r.bucket.slice(0, 13);
      byBucket.set(key, (byBucket.get(key) ?? 0) + r.entries);
    }
    return Array.from(byBucket.entries()).sort(([a], [b]) => a.localeCompare(b));
  })();
  const maxEntries = Math.max(1, ...chart.map(([, v]) => v));

  const cards = summary
    ? [
        { label: 'Zone entries today', value: summary.zoneEntriesToday, cls: 'text-geo' },
        { label: 'Visitors on site', value: summary.visitorsOnSite, cls: 'text-teal-dark' },
        { label: 'Est. occupancy', value: summary.estimatedOccupancy, cls: 'text-navy-950' },
        { label: 'Active parking', value: summary.activeParkingSessions, cls: 'text-geo' },
        { label: 'Staff checked in', value: summary.staffCurrentlyCheckedIn, cls: 'text-teal-dark' },
        { label: 'Open incidents', value: summary.openIncidents, cls: summary.openIncidents ? 'text-red-600' : 'text-navy-950' },
        { label: 'Active alerts', value: summary.activeAlerts, cls: summary.activeAlerts ? 'text-red-600' : 'text-navy-950' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Footfall & Crowd Analytics</h2>
          <p className="text-sm text-navy-400">Live occupancy, entry rates and dwell times from real zone events.</p>
        </div>
        <div className="flex gap-2">
          <select className={`${input} w-36`} value={range} onChange={(e) => setRange(e.target.value)}>
            {[1, 7, 14, 30].map((d) => (
              <option key={d} value={d}>Last {d}d</option>
            ))}
          </select>
          <select className={`${input} w-32`} value={bucket} onChange={(e) => setBucket(e.target.value as 'hour' | 'day')}>
            <option value="hour">Hourly</option>
            <option value="day">Daily</option>
          </select>
          <select className={`${input} w-64`} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-navy-100 bg-white p-4 text-center shadow-sm">
            <p className={`text-2xl font-bold ${c.cls}`}>{c.value}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-navy-400">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-950">Entries over time</h3>
            <button
              className="text-xs font-medium text-geo hover:underline"
              onClick={() => void exportCsv()}
            >
              Export CSV
            </button>
          </div>
          <div className="mt-4 flex h-40 items-end gap-1">
            {chart.map(([key, v]) => (
              <div key={key} className="group flex flex-1 flex-col items-center justify-end" title={`${key}: ${v} entries`}>
                <div
                  className="w-full rounded-t bg-geo/80 transition-colors group-hover:bg-geo"
                  style={{ height: `${Math.max(4, (v / maxEntries) * 100)}%` }}
                />
                <span className="mt-1 truncate text-[9px] text-navy-400">
                  {bucket === 'day' ? key.slice(5) : key.slice(11)}
                </span>
              </div>
            ))}
            {chart.length === 0 && (
              <p className="w-full text-center text-sm text-navy-400">No footfall data in range.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Live crowd per zone</h3>
          <p className="mt-1 text-xs text-navy-400">Current occupancy + heuristic risk from last-hour entry rate.</p>
          <div className="mt-4 space-y-2">
            {(summary?.zones ?? []).map((z) => (
              <div key={z.zoneId} className="flex items-center justify-between rounded-lg bg-cloud px-4 py-2">
                <div>
                  <p className="text-sm font-medium text-navy-950">{z.zoneName}</p>
                  <p className="text-xs text-navy-400">{z.entriesLastHour} entries last hour</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-navy-950">{z.currentOccupancy}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${RISK_STYLE[z.crowdRisk]}`}>
                    {z.crowdRisk}
                  </span>
                </div>
              </div>
            ))}
            {(summary?.zones.length ?? 0) === 0 && (
              <p className="text-sm text-navy-400">No active zone occupancy.</p>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <div className="border-b border-navy-100 px-5 py-3">
          <h3 className="text-sm font-bold text-navy-950">Footfall detail</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Bucket</th>
              <th className="px-5 py-3">Zone</th>
              <th className="px-5 py-3">Entries</th>
              <th className="px-5 py-3">Exits</th>
              <th className="px-5 py-3">Unique subjects</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {footfall.slice(0, 100).map((r, idx) => (
              <tr key={idx}>
                <td className="px-5 py-2 text-navy-500">{new Date(r.bucket).toLocaleString()}</td>
                <td className="px-5 py-2 font-medium text-navy-950">{r.zoneName}</td>
                <td className="px-5 py-2 text-geo font-semibold">{r.entries}</td>
                <td className="px-5 py-2 text-navy-500">{r.exits}</td>
                <td className="px-5 py-2 text-navy-500">{r.unique_subjects}</td>
              </tr>
            ))}
            {footfall.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No data in range.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <div className="border-b border-navy-100 px-5 py-3">
          <h3 className="text-sm font-bold text-navy-950">Average dwell time</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Zone</th>
              <th className="px-5 py-3">Completed visits</th>
              <th className="px-5 py-3">Avg dwell</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {dwell.map((d) => (
              <tr key={d.zoneId}>
                <td className="px-5 py-2 font-medium text-navy-950">{d.zoneName}</td>
                <td className="px-5 py-2 text-navy-500">{d.completed_visits}</td>
                <td className="px-5 py-2 text-navy-500">
                  {d.avg_dwell_seconds ? `${Math.round(d.avg_dwell_seconds / 60)} min` : '—'}
                </td>
              </tr>
            ))}
            {dwell.length === 0 && (
              <tr><td colSpan={3} className="px-5 py-8 text-center text-navy-400">No completed visits yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
