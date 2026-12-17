'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface ZoneEvent {
  id: string;
  subjectId: string;
  eventType: string;
  latitude: number | null;
  longitude: number | null;
  occurredAt: string;
  zoneId: string;
}

export default function ZoneEventsPage() {
  const [events, setEvents] = useState<ZoneEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await api.get<ZoneEvent[]>('/zone-events?take=100'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 10000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Live Zone Events</h2>
          <p className="text-sm text-navy-400">Geofence entries, exits and presence signals — refreshes every 10s.</p>
        </div>
        <button onClick={() => void load()} className="rounded-lg border border-navy-100 bg-white px-4 py-2 text-sm font-medium text-navy-700 hover:bg-cloud">
          Refresh
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Time</th>
              <th className="px-5 py-3">Event</th>
              <th className="px-5 py-3">Subject</th>
              <th className="px-5 py-3">Location</th>
              <th className="px-5 py-3">Zone</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {events.map((e) => (
              <tr key={e.id}>
                <td className="px-5 py-3 text-navy-500">{new Date(e.occurredAt).toLocaleString()}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    e.eventType === 'enter' ? 'bg-teal/10 text-teal-dark'
                    : e.eventType === 'exit' ? 'bg-red-50 text-red-600'
                    : 'bg-geo/10 text-geo'
                  }`}>
                    {e.eventType}
                  </span>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-navy-600">{e.subjectId}</td>
                <td className="px-5 py-3 text-navy-500">
                  {e.latitude != null ? `${e.latitude.toFixed(5)}, ${e.longitude?.toFixed(5)}` : '—'}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-navy-500">{e.zoneId.slice(0, 8)}</td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No zone events recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
