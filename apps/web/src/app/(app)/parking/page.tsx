'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Availability {
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  out_of_service: number;
  occupancyRate: number;
}

interface Bay {
  id: string;
  bayCode: string;
  zoneName: string | null;
  status: string;
  isAccessible: boolean;
  isEv: boolean;
}

interface Session {
  id: string;
  status: string;
  startedAt: string;
  endedAt: string | null;
  feeAmount: number | null;
  bay?: { bayCode: string };
  vehicle?: { plateNumber: string };
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const BAY_COLOR: Record<string, string> = {
  available: 'bg-teal/10 text-teal-dark',
  occupied: 'bg-geo/10 text-geo',
  reserved: 'bg-amber-50 text-amber-600',
  out_of_service: 'bg-navy-100 text-navy-500',
};

export default function ParkingPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [avail, setAvail] = useState<Availability | null>(null);
  const [bays, setBays] = useState<Bay[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [plate, setPlate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!facilityId) return;
    try {
      const [a, b, s] = await Promise.all([
        api.get<Availability>(`/facilities/${facilityId}/parking/availability`),
        api.get<Bay[]>(`/facilities/${facilityId}/parking/bays`),
        api.get<Session[]>(`/parking/sessions?facilityId=${facilityId}&take=50`),
      ]);
      setAvail(a);
      setBays(b);
      setSessions(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load parking data');
    }
  }, [facilityId]);

  useEffect(() => {
    api.get<Facility[]>('/facilities').then((f) => {
      setFacilities(f);
      if (f.length) setFacilityId(f[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 15000);
    return () => clearInterval(t);
  }, [load]);

  const start = async () => {
    if (!plate.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await api.post<{ bay: Bay; vehicle: { plateNumber: string } }>(
        '/parking/sessions/start',
        { facilityId, plateNumber: plate.trim(), entryMethod: 'app' },
      );
      setNotice(`Session started — bay ${r.bay.bayCode} assigned to ${r.vehicle.plateNumber}`);
      setPlate('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start session');
    } finally {
      setBusy(false);
    }
  };

  const end = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ feeAmount: number }>(`/parking/sessions/${id}/end`, {});
      setNotice(`Session ended — fee GHS ${r.feeAmount.toFixed(2)}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not end session');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Smart Parking</h2>
          <p className="text-sm text-navy-400">Live bay availability, sessions and tariffs.</p>
        </div>
        <select className={`${input} w-64`} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{notice}</p>}

      {avail && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {[
            { label: 'Available', value: avail.available, cls: 'text-teal-dark' },
            { label: 'Occupied', value: avail.occupied, cls: 'text-geo' },
            { label: 'Reserved', value: avail.reserved, cls: 'text-amber-600' },
            { label: 'Out of service', value: avail.out_of_service, cls: 'text-navy-500' },
            { label: 'Occupancy', value: `${Math.round(avail.occupancyRate * 100)}%`, cls: 'text-navy-950' },
          ].map((c) => (
            <div key={c.label} className="rounded-xl border border-navy-100 bg-white p-4 text-center shadow-sm">
              <p className={`text-2xl font-bold ${c.cls}`}>{c.value}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-navy-400">{c.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Start session</h3>
          <div className="mt-3 flex gap-2">
            <input className={input} placeholder="Plate number (e.g. GR-1234-25)" value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())} />
            <button onClick={() => void start()} disabled={busy || !plate.trim()}
              className="shrink-0 rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50">
              Park
            </button>
          </div>
          <p className="mt-3 text-xs text-navy-400">
            Auto-assigns the first available bay. Vehicle registers on first use.
          </p>
        </div>

        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-bold text-navy-950">Bays</h3>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {bays.map((b) => (
              <div key={b.id} className={`rounded-lg px-2 py-2 text-center text-xs font-semibold ${BAY_COLOR[b.status] ?? 'bg-navy-100'}`}>
                <p>{b.bayCode}</p>
                <p className="mt-0.5 text-[10px] font-normal opacity-75">{b.status}</p>
              </div>
            ))}
            {bays.length === 0 && (
              <p className="col-span-full text-sm text-navy-400">No bays configured for this facility.</p>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Session</th>
              <th className="px-5 py-3">Bay</th>
              <th className="px-5 py-3">Vehicle</th>
              <th className="px-5 py-3">Started</th>
              <th className="px-5 py-3">Fee</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {sessions.map((s) => (
              <tr key={s.id}>
                <td className="px-5 py-3 font-mono text-xs text-navy-500">{s.id.slice(0, 8)}</td>
                <td className="px-5 py-3 font-medium">{s.bay?.bayCode ?? '—'}</td>
                <td className="px-5 py-3">{s.vehicle?.plateNumber ?? '—'}</td>
                <td className="px-5 py-3 text-navy-500">{new Date(s.startedAt).toLocaleString()}</td>
                <td className="px-5 py-3">{s.feeAmount != null ? `GHS ${s.feeAmount.toFixed(2)}` : '—'}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${s.status === 'active' ? 'bg-geo/10 text-geo' : 'bg-teal/10 text-teal-dark'}`}>
                    {s.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  {s.status === 'active' && (
                    <button onClick={() => void end(s.id)} disabled={busy}
                      className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50">
                      End session
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr><td colSpan={7} className="px-5 py-8 text-center text-navy-400">No sessions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
