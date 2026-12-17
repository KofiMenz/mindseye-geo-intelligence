'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Incident {
  id: string;
  title: string;
  description: string | null;
  type: string;
  severity: string;
  status: string;
  locationLabel: string | null;
  subjectRef: string | null;
  occurredAt: string | null;
  facility?: { name: string };
  zone?: { name: string } | null;
  notes?: { id: string; body: string; createdAt: string; author?: { firstName: string; lastName: string } }[];
}

interface Alert {
  id: string;
  title: string;
  type: string;
  severity: string;
  status: string;
  message: string;
  createdAt: string;
  facility?: { name: string } | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const SEV_STYLE: Record<string, string> = {
  low: 'bg-navy-100 text-navy-500',
  medium: 'bg-amber-50 text-amber-600',
  high: 'bg-orange-50 text-orange-600',
  critical: 'bg-red-50 text-red-600',
  advisory: 'bg-navy-100 text-navy-500',
  urgent: 'bg-amber-50 text-amber-600',
};

const STATUS_STYLE: Record<string, string> = {
  open: 'bg-red-50 text-red-600',
  acknowledged: 'bg-amber-50 text-amber-600',
  resolved: 'bg-teal/10 text-teal-dark',
  closed: 'bg-navy-100 text-navy-500',
  active: 'bg-red-50 text-red-600',
  cancelled: 'bg-navy-100 text-navy-500',
};

export default function SecurityPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [note, setNote] = useState('');
  const [form, setForm] = useState({
    type: 'suspicious_activity', severity: 'medium', title: '', description: '', locationLabel: '',
  });
  const [alertForm, setAlertForm] = useState({ type: 'security', severity: 'urgent', title: '', message: '' });
  const [tab, setTab] = useState<'incidents' | 'alerts'>('incidents');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = facilityId ? `?facilityId=${facilityId}&take=100` : '?take=100';
      const [i, a] = await Promise.all([
        api.get<Incident[]>(`/incidents${qs}`),
        api.get<Alert[]>(`/alerts${qs.replace('take=100', 'status=active')}`),
      ]);
      setIncidents(i);
      setAlerts(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load security data');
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
    const t = setInterval(() => void load(), 20000);
    return () => clearInterval(t);
  }, [load]);

  const openIncident = async (i: Incident) => {
    try {
      setSelected(await api.get<Incident>(`/incidents/${i.id}`));
    } catch { setSelected(i); }
  };

  const report = async () => {
    if (!form.title.trim() || !facilityId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/incidents', {
        facilityId,
        type: form.type,
        severity: form.severity,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        locationLabel: form.locationLabel.trim() || undefined,
      });
      setNotice('Incident reported');
      setForm({ type: 'suspicious_activity', severity: 'medium', title: '', description: '', locationLabel: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report failed');
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (i: Incident, status: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/incidents/${i.id}`, { status });
      await load();
      if (selected?.id === i.id) await openIncident({ ...i, status });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  const addNote = async () => {
    if (!selected || !note.trim()) return;
    setBusy(true);
    try {
      await api.post(`/incidents/${selected.id}/notes`, { body: note.trim() });
      setNote('');
      await openIncident(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Note failed');
    } finally {
      setBusy(false);
    }
  };

  const trigger = async () => {
    if (!alertForm.title.trim() || !alertForm.message.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/alerts', {
        facilityId: facilityId || undefined,
        type: alertForm.type,
        severity: alertForm.severity,
        title: alertForm.title.trim(),
        message: alertForm.message.trim(),
      });
      setNotice('Emergency alert triggered and broadcast');
      setAlertForm({ type: 'security', severity: 'urgent', title: '', message: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Alert failed');
    } finally {
      setBusy(false);
    }
  };

  const resolveAlert = async (a: Alert) => {
    setBusy(true);
    try {
      await api.post(`/alerts/${a.id}/resolve`, { note: 'Resolved via command centre' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resolve failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Security & Incidents</h2>
          <p className="text-sm text-navy-400">Incident reporting, restricted-zone alerts and emergency broadcasts.</p>
        </div>
        <select className={`${input} w-64`} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{notice}</p>}

      {alerts.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <h3 className="text-sm font-bold text-red-700">Active emergency alerts</h3>
          <div className="mt-2 space-y-2">
            {alerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg bg-white/70 px-4 py-2 text-sm">
                <div>
                  <span className="font-semibold text-navy-950">{a.title}</span>
                  <span className="ml-2 text-xs text-navy-500">{a.type} · {a.severity} · {new Date(a.createdAt).toLocaleString()}</span>
                </div>
                <button onClick={() => void resolveAlert(a)} disabled={busy}
                  className="text-xs font-semibold text-teal-dark hover:underline disabled:opacity-50">
                  Resolve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        {(['incidents', 'alerts'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-navy-950 text-white' : 'bg-white text-navy-500 border border-navy-100'}`}>
            {t === 'incidents' ? `Incidents (${incidents.length})` : 'Trigger alert'}
          </button>
        ))}
      </div>

      {tab === 'incidents' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-navy-950">Report incident</h3>
            <div className="mt-3 space-y-2">
              <select className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {['theft', 'vandalism', 'medical', 'fire', 'suspicious_activity', 'injury', 'lost_property', 'other'].map((t) => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
              <select className={input} value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                {['low', 'medium', 'high', 'critical'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input className={input} placeholder="Title" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <input className={input} placeholder="Location label" value={form.locationLabel}
                onChange={(e) => setForm({ ...form, locationLabel: e.target.value })} />
              <textarea className={input} rows={3} placeholder="Description" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <button onClick={() => void report()} disabled={busy || !form.title.trim()}
                className="w-full rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50">
                Report incident
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm lg:col-span-2">
            <table className="w-full text-sm">
              <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100">
                {incidents.map((i) => (
                  <tr key={i.id} onClick={() => void openIncident(i)} className="cursor-pointer hover:bg-cloud/60">
                    <td className="px-5 py-3">
                      <p className="font-medium text-navy-950">{i.title}</p>
                      <p className="text-xs text-navy-400">{i.locationLabel ?? i.facility?.name ?? ''}{i.subjectRef ? ` · ${i.subjectRef}` : ''}</p>
                    </td>
                    <td className="px-5 py-3 text-navy-500">{i.type.replace('_', ' ')}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${SEV_STYLE[i.severity]}`}>{i.severity}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[i.status]}`}>{i.status}</span>
                    </td>
                    <td className="px-5 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                      <select className="rounded border border-navy-100 px-2 py-1 text-xs" value={i.status}
                        disabled={busy} onChange={(ev) => void setStatus(i, ev.target.value)}>
                        {['open', 'acknowledged', 'resolved', 'closed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {incidents.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No incidents reported.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-xl rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Trigger emergency alert</h3>
          <p className="mt-1 text-xs text-navy-400">Broadcasts immediately to all connected clients in this organisation via WebSocket.</p>
          <div className="mt-4 space-y-2">
            <select className={input} value={alertForm.type} onChange={(e) => setAlertForm({ ...alertForm, type: e.target.value })}>
              {['evacuation', 'lockdown', 'fire', 'medical', 'security', 'weather', 'other'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select className={input} value={alertForm.severity} onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })}>
              {['advisory', 'urgent', 'critical'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input className={input} placeholder="Title" value={alertForm.title}
              onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} />
            <textarea className={input} rows={4} placeholder="Message shown to all users" value={alertForm.message}
              onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })} />
            <button onClick={() => void trigger()} disabled={busy || !alertForm.title.trim() || !alertForm.message.trim()}
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
              Trigger alert
            </button>
          </div>
        </div>
      )}

      {selected && (
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-950">{selected.title}</h3>
            <button onClick={() => setSelected(null)} className="text-xs text-navy-400 hover:underline">Close</button>
          </div>
          <p className="mt-1 text-xs text-navy-500">
            {selected.type.replace('_', ' ')} · {selected.severity} · {selected.status}
            {selected.zone ? ` · Zone: ${selected.zone.name}` : ''}
          </p>
          {selected.description && <p className="mt-3 text-sm text-navy-700">{selected.description}</p>}
          <div className="mt-4 space-y-2">
            {(selected.notes ?? []).map((n) => (
              <div key={n.id} className="rounded-lg bg-cloud px-4 py-2 text-sm">
                <span className="font-medium text-navy-700">{n.author ? `${n.author.firstName} ${n.author.lastName}` : 'System'}</span>
                <span className="ml-2 text-xs text-navy-400">{new Date(n.createdAt).toLocaleString()}</span>
                <p className="mt-1 text-navy-600">{n.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input className={input} placeholder="Add note…" value={note}
              onChange={(e) => setNote(e.target.value)} />
            <button onClick={() => void addNote()} disabled={busy || !note.trim()}
              className="shrink-0 rounded-lg bg-navy-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
