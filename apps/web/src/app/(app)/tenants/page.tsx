'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Tenant {
  id: string;
  name: string;
  unitNumber: string | null;
  category: string;
  status: string;
  contactName: string | null;
  contactPhone: string | null;
  monthlyRent: number | null;
  currency: string;
  leaseEnd: string | null;
  facility?: { name: string };
  space?: { name: string } | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-600',
  active: 'bg-teal/10 text-teal-dark',
  suspended: 'bg-red-50 text-red-600',
  vacant: 'bg-navy-100 text-navy-500',
};

export default function TenantsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [form, setForm] = useState({
    name: '', unitNumber: '', category: 'retail', contactName: '', contactPhone: '', monthlyRent: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!facilityId) return;
    try {
      const qs = `?facilityId=${facilityId}&take=200${statusFilter ? `&status=${statusFilter}` : ''}`;
      setTenants(await api.get<Tenant[]>(`/tenants${qs}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tenants');
    }
  }, [facilityId, statusFilter]);

  useEffect(() => {
    api.get<Facility[]>('/facilities').then((f) => {
      setFacilities(f);
      if (f.length) setFacilityId(f[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const register = async () => {
    if (!form.name.trim() || !facilityId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/tenants', {
        facilityId,
        name: form.name.trim(),
        unitNumber: form.unitNumber.trim() || undefined,
        category: form.category,
        contactName: form.contactName.trim() || undefined,
        contactPhone: form.contactPhone.trim() || undefined,
        monthlyRent: form.monthlyRent ? Number(form.monthlyRent) : undefined,
      });
      setNotice(`Tenant "${form.name}" registered`);
      setForm({ name: '', unitNumber: '', category: 'retail', contactName: '', contactPhone: '', monthlyRent: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (t: Tenant, status: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/tenants/${t.id}`, { status });
      await load();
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
          <h2 className="text-lg font-bold text-navy-950">Tenants</h2>
          <p className="text-sm text-navy-400">Mall/shopping tenants, units and lease status.</p>
        </div>
        <div className="flex gap-2">
          <select className={`${input} w-40`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {['pending', 'active', 'suspended', 'vacant'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className={`${input} w-64`} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{notice}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Register tenant</h3>
          <div className="mt-3 space-y-2">
            <input className={input} placeholder="Business name" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={input} placeholder="Unit / shop no." value={form.unitNumber}
              onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} />
            <select className={input} value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['retail', 'food_beverage', 'services', 'entertainment', 'health', 'education', 'office', 'other'].map((c) => (
                <option key={c} value={c}>{c.replace('_', ' ')}</option>
              ))}
            </select>
            <input className={input} placeholder="Contact name" value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
            <input className={input} placeholder="Contact phone" value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
            <input className={input} placeholder="Monthly rent (GHS)" type="number" value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} />
            <button onClick={() => void register()} disabled={busy || !form.name.trim()}
              className="w-full rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50">
              Register tenant
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
              <tr>
                <th className="px-5 py-3">Tenant</th>
                <th className="px-5 py-3">Unit</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Rent</th>
                <th className="px-5 py-3">Lease end</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-950">{t.name}</p>
                    <p className="text-xs text-navy-400">{t.contactName ?? ''} {t.contactPhone ?? ''}</p>
                  </td>
                  <td className="px-5 py-3 text-navy-500">{t.unitNumber ?? t.space?.name ?? '—'}</td>
                  <td className="px-5 py-3 text-navy-500">{t.category.replace('_', ' ')}</td>
                  <td className="px-5 py-3 text-navy-500">
                    {t.monthlyRent != null ? `${t.currency} ${Number(t.monthlyRent).toLocaleString()}` : '—'}
                  </td>
                  <td className="px-5 py-3 text-navy-500">{t.leaseEnd ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[t.status]}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <select
                      className="rounded border border-navy-100 px-2 py-1 text-xs"
                      value={t.status}
                      disabled={busy}
                      onChange={(e) => void setStatus(t, e.target.value)}
                    >
                      {['pending', 'active', 'suspended', 'vacant'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {tenants.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-8 text-center text-navy-400">No tenants for this facility.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
