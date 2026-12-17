'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Zone {
  id: string;
  name: string;
}

interface Promotion {
  id: string;
  title: string;
  body: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  audience: string;
  status: string;
  startsAt: string;
  endsAt: string;
  facility?: { name: string } | null;
  zone?: { name: string } | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';
const btn =
  'rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50';

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-cloud text-navy-400',
  active: 'bg-teal/10 text-teal-dark',
  paused: 'bg-amber-50 text-amber-600',
  ended: 'bg-cloud text-navy-400',
};

export default function PromotionsPage() {
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    facilityId: '',
    zoneId: '',
    title: '',
    body: '',
    ctaLabel: '',
    ctaUrl: '',
    audience: 'consented',
    startsAt: '',
    endsAt: '',
  });
  const [stats, setStats] = useState<Record<string, Record<string, number>>>({});
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const p = await api.get<Promotion[]>('/promotions');
      setPromos(p);
      setErr(null);
      const s: Record<string, Record<string, number>> = {};
      await Promise.all(
        p.slice(0, 20).map(async (promo) => {
          try {
            s[promo.id] = await api.get<Record<string, number>>(`/promotions/${promo.id}/stats`);
          } catch {
            /* stats optional */
          }
        }),
      );
      setStats(s);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load promotions');
    }
  }, []);

  useEffect(() => {
    void load();
    api.get<Facility[]>('/facilities').then((f) => {
      setFacilities(f);
      if (f.length) {
        setFacilityId(f[0].id);
        setForm((prev) => ({ ...prev, facilityId: f[0].id }));
        api.get<Zone[]>(`/geofences?facilityId=${f[0].id}`)
          .then(setZones)
          .catch(() => {});
      }
    }).catch(() => {});
  }, [load]);

  const onFacilityChange = (id: string) => {
    setFacilityId(id);
    setForm((prev) => ({ ...prev, facilityId: id, zoneId: '' }));
    setZones([]);
    if (id) {
      api.get<Zone[]>(`/geofences?facilityId=${id}`).then(setZones).catch(() => {});
    }
  };

  const create = async () => {
    setErr(null);
    try {
      await api.post('/promotions', {
        facilityId: form.facilityId || undefined,
        zoneId: form.zoneId || undefined,
        title: form.title,
        body: form.body || undefined,
        ctaLabel: form.ctaLabel || undefined,
        ctaUrl: form.ctaUrl || undefined,
        audience: form.audience,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
      });
      setShowForm(false);
      setForm({ ...form, title: '', body: '', ctaLabel: '', ctaUrl: '' });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to create promotion');
    }
  };

  const setStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/promotions/${id}`, { status });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Promotions</h2>
          <p className="text-sm text-navy-400">
            Location-based offers served only to consented audiences inside targeted zones.
          </p>
        </div>
        <button className={btn} onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Close' : 'New promotion'}
        </button>
      </div>

      {err && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{err}</p>}

      {showForm && (
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-500">Facility</label>
              <select className={input} value={form.facilityId} onChange={(e) => onFacilityChange(e.target.value)}>
                <option value="">All facilities</option>
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-500">Zone (optional)</label>
              <select className={input} value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
                <option value="">Facility-wide</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-navy-500">Title</label>
              <input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-navy-500">Body</label>
              <textarea className={input} rows={2} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-500">CTA label</label>
              <input className={input} value={form.ctaLabel} onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-500">CTA URL</label>
              <input className={input} value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-500">Audience</label>
              <select className={input} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                <option value="consented">Consented only (marketing consent required)</option>
                <option value="all">Everyone in scope</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-500">Starts</label>
                <input type="datetime-local" className={input} value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-500">Ends</label>
                <input type="datetime-local" className={input} value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
              </div>
            </div>
          </div>
          <button className={`${btn} mt-4`} disabled={!form.title || !form.startsAt || !form.endsAt} onClick={() => void create()}>
            Create draft
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Promotion</th>
              <th className="px-5 py-3">Scope</th>
              <th className="px-5 py-3">Audience</th>
              <th className="px-5 py-3">Window</th>
              <th className="px-5 py-3">Engagement</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {promos.map((p) => {
              const s = stats[p.id] ?? {};
              return (
                <tr key={p.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-950">{p.title}</p>
                    {p.body && <p className="mt-0.5 line-clamp-1 text-xs text-navy-400">{p.body}</p>}
                  </td>
                  <td className="px-5 py-3 text-xs text-navy-500">
                    {p.zone?.name ?? p.facility?.name ?? 'All facilities'}
                  </td>
                  <td className="px-5 py-3 text-xs text-navy-500">{p.audience}</td>
                  <td className="px-5 py-3 text-xs text-navy-500">
                    {new Date(p.startsAt).toLocaleDateString()} → {new Date(p.endsAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-xs text-navy-500">
                    {s.impression ?? 0} imp · {s.click ?? 0} clicks · {s.redeem ?? 0} redeems
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[p.status]}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {p.status === 'draft' && (
                      <button className="mr-3 text-xs font-medium text-teal-dark hover:underline" onClick={() => void setStatus(p.id, 'active')}>
                        Activate
                      </button>
                    )}
                    {p.status === 'active' && (
                      <button className="mr-3 text-xs font-medium text-amber-600 hover:underline" onClick={() => void setStatus(p.id, 'paused')}>
                        Pause
                      </button>
                    )}
                    {p.status === 'paused' && (
                      <button className="mr-3 text-xs font-medium text-teal-dark hover:underline" onClick={() => void setStatus(p.id, 'active')}>
                        Resume
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {promos.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-navy-400">
                  No promotions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
