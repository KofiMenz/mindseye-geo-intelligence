'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Asset {
  id: string;
  name: string;
  assetTag: string;
  category: string;
  status: string;
  lastLocationLabel: string | null;
  lastSeenAt: string | null;
  facility?: { name: string };
  custodian?: { firstName: string; lastName: string } | null;
}

interface AssetEvent {
  id: string;
  type: string;
  fromValue: string | null;
  toValue: string | null;
  locationLabel: string | null;
  notes: string | null;
  createdAt: string;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const STATUS_STYLE: Record<string, string> = {
  active: 'bg-teal/10 text-teal-dark',
  in_transit: 'bg-geo/10 text-geo',
  maintenance: 'bg-amber-50 text-amber-600',
  lost: 'bg-red-50 text-red-600',
  retired: 'bg-navy-100 text-navy-500',
};

export default function AssetsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selected, setSelected] = useState<Asset | null>(null);
  const [events, setEvents] = useState<AssetEvent[]>([]);
  const [form, setForm] = useState({ name: '', assetTag: '', category: 'equipment', locationLabel: '' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = facilityId ? `?facilityId=${facilityId}&take=200` : '?take=200';
      setAssets(await api.get<Asset[]>(`/assets${qs}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assets');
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
  }, [load]);

  const openDetail = async (a: Asset) => {
    setSelected(a);
    setEvents([]);
    try {
      setEvents(await api.get<AssetEvent[]>(`/assets/${a.id}/events`));
    } catch { /* ignore */ }
  };

  const register = async () => {
    if (!form.name.trim() || !form.assetTag.trim() || !facilityId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/assets', {
        name: form.name.trim(),
        assetTag: form.assetTag.trim().toUpperCase(),
        category: form.category,
        facilityId,
        lastLocationLabel: form.locationLabel.trim() || undefined,
      });
      setNotice(`Asset ${form.assetTag} registered`);
      setForm({ name: '', assetTag: '', category: 'equipment', locationLabel: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const ping = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const label = prompt('Location label (e.g. Bay 4, Floor 2)?', selected.lastLocationLabel ?? '');
      if (label === null) return;
      await api.post(`/assets/${selected.id}/location`, { locationLabel: label || undefined, method: 'manual' });
      await openDetail({ ...selected });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Location update failed');
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (status: string) => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await api.post(`/assets/${selected.id}/status`, { status });
      await load();
      const fresh = assets.find((a) => a.id === selected.id);
      if (fresh) await openDetail(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Asset Tracking</h2>
          <p className="text-sm text-navy-400">Register, locate and manage facility assets.</p>
        </div>
        <select className={`${input} w-64`} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{notice}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Register asset</h3>
          <div className="mt-3 space-y-2">
            <input className={input} placeholder="Asset name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={input} placeholder="Asset tag / serial" value={form.assetTag}
              onChange={(e) => setForm({ ...form, assetTag: e.target.value.toUpperCase() })} />
            <select className={input} value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['equipment', 'vehicle', 'it_hardware', 'furniture', 'medical', 'tool', 'other'].map((c) => (
                <option key={c} value={c}>{c.replace('_', ' ')}</option>
              ))}
            </select>
            <input className={input} placeholder="Initial location label" value={form.locationLabel}
              onChange={(e) => setForm({ ...form, locationLabel: e.target.value })} />
            <button onClick={() => void register()} disabled={busy || !form.name.trim() || !form.assetTag.trim()}
              className="w-full rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50">
              Register asset
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
              <tr>
                <th className="px-5 py-3">Asset</th>
                <th className="px-5 py-3">Tag</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Last seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {assets.map((a) => (
                <tr key={a.id} onClick={() => void openDetail(a)} className="cursor-pointer hover:bg-cloud/60">
                  <td className="px-5 py-3 font-medium text-navy-950">{a.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-navy-500">{a.assetTag}</td>
                  <td className="px-5 py-3 text-navy-500">{a.category.replace('_', ' ')}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[a.status]}`}>
                      {a.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-navy-500">
                    {a.lastLocationLabel ?? '—'}
                    {a.lastSeenAt && <span className="block text-xs text-navy-400">{new Date(a.lastSeenAt).toLocaleString()}</span>}
                  </td>
                </tr>
              ))}
              {assets.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No assets registered.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-navy-950">{selected.name} <span className="font-mono text-xs text-navy-400">({selected.assetTag})</span></h3>
              <p className="mt-1 text-xs text-navy-400">
                {selected.custodian ? `Custodian: ${selected.custodian.firstName} ${selected.custodian.lastName}` : 'No custodian'}
                {selected.lastLocationLabel ? ` · Last: ${selected.lastLocationLabel}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => void ping()} disabled={busy}
                className="rounded-lg border border-geo px-3 py-1.5 text-xs font-semibold text-geo hover:bg-geo/5 disabled:opacity-50">
                Report location
              </button>
              {['active', 'in_transit', 'maintenance', 'lost', 'retired'].map((s) => (
                <button key={s} onClick={() => void setStatus(s)} disabled={busy || selected.status === s}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40 ${STATUS_STYLE[s]}`}>
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 space-y-1">
            {events.map((e) => (
              <div key={e.id} className="flex items-center gap-3 text-xs text-navy-500">
                <span className="w-32 shrink-0 text-navy-400">{new Date(e.createdAt).toLocaleString()}</span>
                <span className="font-semibold text-navy-700">{e.type.replace('_', ' ')}</span>
                <span>{e.fromValue && e.toValue ? `${e.fromValue} → ${e.toValue}` : e.toValue ?? e.locationLabel ?? ''}</span>
                {e.notes && <span className="text-navy-400">({e.notes})</span>}
              </div>
            ))}
            {events.length === 0 && <p className="text-xs text-navy-400">No events yet.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
