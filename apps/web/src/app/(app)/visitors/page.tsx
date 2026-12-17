'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Visitor {
  id: string;
  fullName: string;
  phone: string;
  hostName: string | null;
  purpose: string | null;
  status: string;
  qrToken: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  facility?: { name: string } | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const STATUS_STYLE: Record<string, string> = {
  expected: 'bg-amber-50 text-amber-600',
  checked_in: 'bg-geo/10 text-geo',
  checked_out: 'bg-teal/10 text-teal-dark',
  cancelled: 'bg-navy-100 text-navy-500',
};

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [form, setForm] = useState({ fullName: '', phone: '', hostName: '', purpose: '' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = statusFilter ? `?status=${statusFilter}&take=100` : '?take=100';
      setVisitors(await api.get<Visitor[]>(`/visitors${qs}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load visitors');
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 20000);
    return () => clearInterval(t);
  }, [load]);

  const register = async () => {
    if (!form.fullName.trim() || !form.phone.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const v = await api.post<Visitor>('/visitors', {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        hostName: form.hostName.trim() || undefined,
        purpose: form.purpose.trim() || undefined,
        privacyConsent: true,
      });
      setNotice(`Registered ${v.fullName} — QR pass issued`);
      setForm({ fullName: '', phone: '', hostName: '', purpose: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const act = async (id: string, action: 'check-in' | 'check-out' | 'cancel') => {
    setBusy(true);
    setError(null);
    try {
      await api.post(`/visitors/${id}/${action}`, {});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-950">Visitors</h2>
        <p className="text-sm text-navy-400">Pre-registration, QR passes and check-in/out.</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{notice}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Register visitor</h3>
          <div className="mt-3 space-y-2">
            <input className={input} placeholder="Full name" value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <input className={input} placeholder="Phone (+233...)" value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className={input} placeholder="Host / department" value={form.hostName}
              onChange={(e) => setForm({ ...form, hostName: e.target.value })} />
            <input className={input} placeholder="Purpose" value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
            <button onClick={() => void register()} disabled={busy || !form.fullName.trim() || !form.phone.trim()}
              className="w-full rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50">
              Register & issue QR pass
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
            <h3 className="text-sm font-bold text-navy-950">Directory</h3>
            <select className={`${input} w-40`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {['expected', 'checked_in', 'checked_out', 'cancelled'].map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
              <tr>
                <th className="px-5 py-3">Visitor</th>
                <th className="px-5 py-3">Host</th>
                <th className="px-5 py-3">Facility</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {visitors.map((v) => (
                <tr key={v.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-950">{v.fullName}</p>
                    <p className="text-xs text-navy-400">{v.phone}</p>
                  </td>
                  <td className="px-5 py-3 text-navy-500">{v.hostName ?? '—'}</td>
                  <td className="px-5 py-3 text-navy-500">{v.facility?.name ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[v.status]}`}>
                      {v.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      {v.status !== 'checked_in' && v.status !== 'cancelled' && v.status !== 'checked_out' && (
                        <button onClick={() => void act(v.id, 'check-in')} disabled={busy}
                          className="text-xs font-medium text-geo hover:underline disabled:opacity-50">
                          Check in
                        </button>
                      )}
                      {v.status === 'checked_in' && (
                        <button onClick={() => void act(v.id, 'check-out')} disabled={busy}
                          className="text-xs font-medium text-teal-dark hover:underline disabled:opacity-50">
                          Check out
                        </button>
                      )}
                      {v.status === 'expected' && (
                        <button onClick={() => void act(v.id, 'cancel')} disabled={busy}
                          className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50">
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {visitors.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No visitors registered.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
