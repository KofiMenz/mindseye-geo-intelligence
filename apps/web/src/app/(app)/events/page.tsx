'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface FacilityEvent {
  id: string;
  title: string;
  type: string;
  status: string;
  venue: string | null;
  startAt: string;
  endAt: string;
  expectedVisitors: number | null;
  facility?: { name: string };
}

interface Exhibitor {
  id: string;
  name: string;
  boothNumber: string | null;
  category: string;
  status: string;
  tenant?: { name: string } | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-navy-100 text-navy-500',
  published: 'bg-teal/10 text-teal-dark',
  cancelled: 'bg-red-50 text-red-600',
  completed: 'bg-geo/10 text-geo',
};

export default function EventsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [events, setEvents] = useState<FacilityEvent[]>([]);
  const [selected, setSelected] = useState<FacilityEvent | null>(null);
  const [exhibitors, setExhibitors] = useState<Exhibitor[]>([]);
  const [exForm, setExForm] = useState({ name: '', boothNumber: '', contactName: '', contactPhone: '' });
  const [form, setForm] = useState({
    title: '', type: 'exhibition', venue: '', startAt: '', endAt: '', expectedVisitors: '', organizerName: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = facilityId ? `?facilityId=${facilityId}` : '';
      setEvents(await api.get<FacilityEvent[]>(`/events${qs}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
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

  const openDetail = async (e: FacilityEvent) => {
    setSelected(e);
    try {
      setExhibitors(await api.get<Exhibitor[]>(`/events/${e.id}/exhibitors`));
    } catch { setExhibitors([]); }
  };

  const create = async () => {
    if (!form.title.trim() || !form.startAt || !form.endAt || !facilityId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/events', {
        facilityId,
        title: form.title.trim(),
        type: form.type,
        venue: form.venue.trim() || undefined,
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        expectedVisitors: form.expectedVisitors ? Number(form.expectedVisitors) : undefined,
        organizerName: form.organizerName.trim() || undefined,
      });
      setNotice(`Event "${form.title}" created as draft`);
      setForm({ title: '', type: 'exhibition', venue: '', startAt: '', endAt: '', expectedVisitors: '', organizerName: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create event');
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (e: FacilityEvent, status: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/events/${e.id}`, { status });
      await load();
      if (selected?.id === e.id) await openDetail({ ...e, status });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  const addExhibitor = async () => {
    if (!selected || !exForm.name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await api.post(`/events/${selected.id}/exhibitors`, {
        name: exForm.name.trim(),
        boothNumber: exForm.boothNumber.trim() || undefined,
        contactName: exForm.contactName.trim() || undefined,
        contactPhone: exForm.contactPhone.trim() || undefined,
      });
      setExForm({ name: '', boothNumber: '', contactName: '', contactPhone: '' });
      await openDetail(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add exhibitor');
    } finally {
      setBusy(false);
    }
  };

  const exhibitorStatus = async (ex: Exhibitor, status: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await api.patch(`/events/${selected.id}/exhibitors/${ex.id}`, { status });
      await openDetail(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Events & Exhibitions</h2>
          <p className="text-sm text-navy-400">Exhibitions, trade fairs, conferences and crowd planning.</p>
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
          <h3 className="text-sm font-bold text-navy-950">New event</h3>
          <div className="mt-3 space-y-2">
            <input className={input} placeholder="Title" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <select className={input} value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {['exhibition', 'trade_fair', 'conference', 'concert', 'sports', 'promotion', 'other'].map((t) => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
            <input className={input} placeholder="Venue / hall" value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            <input className={input} type="datetime-local" value={form.startAt}
              onChange={(e) => setForm({ ...form, startAt: e.target.value })} />
            <input className={input} type="datetime-local" value={form.endAt}
              onChange={(e) => setForm({ ...form, endAt: e.target.value })} />
            <input className={input} placeholder="Expected visitors" type="number" value={form.expectedVisitors}
              onChange={(e) => setForm({ ...form, expectedVisitors: e.target.value })} />
            <input className={input} placeholder="Organizer" value={form.organizerName}
              onChange={(e) => setForm({ ...form, organizerName: e.target.value })} />
            <button onClick={() => void create()} disabled={busy || !form.title.trim() || !form.startAt || !form.endAt}
              className="w-full rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50">
              Create event
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">When</th>
                <th className="px-5 py-3">Expected</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {events.map((e) => (
                <tr key={e.id} onClick={() => void openDetail(e)} className="cursor-pointer hover:bg-cloud/60">
                  <td className="px-5 py-3 font-medium text-navy-950">{e.title}</td>
                  <td className="px-5 py-3 text-navy-500">{e.type.replace('_', ' ')}</td>
                  <td className="px-5 py-3 text-navy-500">
                    {new Date(e.startAt).toLocaleDateString()} – {new Date(e.endAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-navy-500">{e.expectedVisitors ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[e.status]}`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                    <select className="rounded border border-navy-100 px-2 py-1 text-xs" value={e.status}
                      disabled={busy} onChange={(ev) => void setStatus(e, ev.target.value)}>
                      {['draft', 'published', 'cancelled', 'completed'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-navy-400">No events scheduled.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Exhibitors — {selected.title}</h3>
          <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-2">
              <input className={input} placeholder="Exhibitor name" value={exForm.name}
                onChange={(e) => setExForm({ ...exForm, name: e.target.value })} />
              <input className={input} placeholder="Booth no." value={exForm.boothNumber}
                onChange={(e) => setExForm({ ...exForm, boothNumber: e.target.value })} />
              <input className={input} placeholder="Contact name" value={exForm.contactName}
                onChange={(e) => setExForm({ ...exForm, contactName: e.target.value })} />
              <input className={input} placeholder="Contact phone" value={exForm.contactPhone}
                onChange={(e) => setExForm({ ...exForm, contactPhone: e.target.value })} />
              <button onClick={() => void addExhibitor()} disabled={busy || !exForm.name.trim()}
                className="w-full rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
                Add exhibitor
              </button>
            </div>
            <div className="lg:col-span-2">
              <table className="w-full text-sm">
                <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
                  <tr>
                    <th className="px-4 py-2">Name</th>
                    <th className="px-4 py-2">Booth</th>
                    <th className="px-4 py-2">Tenant</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {exhibitors.map((ex) => (
                    <tr key={ex.id}>
                      <td className="px-4 py-2 font-medium text-navy-950">{ex.name}</td>
                      <td className="px-4 py-2 text-navy-500">{ex.boothNumber ?? '—'}</td>
                      <td className="px-4 py-2 text-navy-500">{ex.tenant?.name ?? '—'}</td>
                      <td className="px-4 py-2">
                        <select className="rounded border border-navy-100 px-2 py-1 text-xs" value={ex.status}
                          disabled={busy} onChange={(ev) => void exhibitorStatus(ex, ev.target.value)}>
                          {['applied', 'confirmed', 'checked_in', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s.replace('_', ' ')}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {exhibitors.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-6 text-center text-navy-400">No exhibitors yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
