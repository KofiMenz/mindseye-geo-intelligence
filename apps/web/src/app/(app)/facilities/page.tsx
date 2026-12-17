'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { FACILITY_TYPES } from '@mindseye/shared';

interface Facility {
  id: string;
  name: string;
  type: string;
  city: string | null;
  country: string | null;
  isActive: boolean;
  buildings?: unknown[];
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

export default function FacilitiesPage() {
  const [items, setItems] = useState<Facility[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'shopping_mall', city: '', country: 'GH' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await api.get<Facility[]>('/facilities'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load facilities');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post('/facilities', {
        name: form.name,
        type: form.type,
        city: form.city || undefined,
        country: form.country || undefined,
      });
      setShowForm(false);
      setForm({ name: '', type: 'shopping_mall', city: '', country: 'GH' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create facility');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Facilities</h2>
          <p className="text-sm text-navy-400">Malls, car parks, hospitals, campuses and more.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark"
        >
          {showForm ? 'Cancel' : 'New facility'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={create} className="grid grid-cols-1 gap-3 rounded-xl border border-navy-100 bg-white p-5 md:grid-cols-4">
          <input className={input} placeholder="Facility name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select className={input} value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {FACILITY_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <input className={input} placeholder="City" value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <button disabled={saving} className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? 'Creating…' : 'Create'}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Location</th>
              <th className="px-5 py-3">Buildings</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {items.map((f) => (
              <tr key={f.id}>
                <td className="px-5 py-3 font-medium text-navy-950">{f.name}</td>
                <td className="px-5 py-3 capitalize text-navy-600">{f.type.replace(/_/g, ' ')}</td>
                <td className="px-5 py-3 text-navy-500">{[f.city, f.country].filter(Boolean).join(', ') || '—'}</td>
                <td className="px-5 py-3 text-navy-500">{f.buildings?.length ?? 0}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${f.isActive ? 'bg-teal/10 text-teal-dark' : 'bg-navy-100 text-navy-500'}`}>
                    {f.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No facilities registered.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
