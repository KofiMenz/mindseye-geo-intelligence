'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { GEOFENCE_ZONE_TYPES } from '@mindseye/shared';

interface Zone {
  id: string;
  name: string;
  zoneType: string;
  alertMode: string;
  isActive: boolean;
  centerLatitude: number | null;
  centerLongitude: number | null;
  radiusMeters: number | null;
  facilityId: string;
}

interface Facility {
  id: string;
  name: string;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

export default function GeofencesPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    facilityId: '',
    name: '',
    zoneType: 'outdoor_gps',
    centerLatitude: '',
    centerLongitude: '',
    radiusMeters: '100',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [z, f] = await Promise.all([
        api.get<Zone[]>('/geofences'),
        api.get<Facility[]>('/facilities'),
      ]);
      setZones(z);
      setFacilities(f);
      if (f.length && !form.facilityId) setForm((s) => ({ ...s, facilityId: f[0].id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load geofences');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const facilityName = (id: string) => facilities.find((f) => f.id === id)?.name ?? id.slice(0, 8);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/facilities/${form.facilityId}/geofences`, {
        name: form.name,
        zoneType: form.zoneType,
        centerLatitude: form.centerLatitude ? Number(form.centerLatitude) : undefined,
        centerLongitude: form.centerLongitude ? Number(form.centerLongitude) : undefined,
        radiusMeters: form.radiusMeters ? Number(form.radiusMeters) : undefined,
      });
      setShowForm(false);
      setForm((s) => ({ ...s, name: '', centerLatitude: '', centerLongitude: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create geofence');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Geofence Zones</h2>
          <p className="text-sm text-navy-400">Outdoor GPS circles and indoor positioning anchors.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark"
        >
          {showForm ? 'Cancel' : 'New zone'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={create} className="grid grid-cols-1 gap-3 rounded-xl border border-navy-100 bg-white p-5 md:grid-cols-3">
          <select className={input} value={form.facilityId}
            onChange={(e) => setForm({ ...form, facilityId: e.target.value })} required>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
          <input className={input} placeholder="Zone name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select className={input} value={form.zoneType}
            onChange={(e) => setForm({ ...form, zoneType: e.target.value })}>
            {GEOFENCE_ZONE_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
          {form.zoneType === 'outdoor_gps' || form.zoneType === 'mixed' ? (
            <>
              <input className={input} placeholder="Latitude" value={form.centerLatitude}
                onChange={(e) => setForm({ ...form, centerLatitude: e.target.value })} />
              <input className={input} placeholder="Longitude" value={form.centerLongitude}
                onChange={(e) => setForm({ ...form, centerLongitude: e.target.value })} />
              <input className={input} placeholder="Radius (metres)" value={form.radiusMeters}
                onChange={(e) => setForm({ ...form, radiusMeters: e.target.value })} />
            </>
          ) : null}
          <button disabled={saving} className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 md:col-span-3 md:w-40">
            {saving ? 'Creating…' : 'Create zone'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {zones.map((z) => (
          <div key={z.id} className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-navy-950">{z.name}</p>
                <p className="text-xs text-navy-400">{facilityName(z.facilityId)}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${z.isActive ? 'bg-teal/10 text-teal-dark' : 'bg-navy-100 text-navy-500'}`}>
                {z.isActive ? 'Active' : 'Off'}
              </span>
            </div>
            <div className="mt-4 space-y-1 text-xs text-navy-500">
              <p>Type: <span className="capitalize">{z.zoneType.replace(/_/g, ' ')}</span></p>
              <p>Alert mode: {z.alertMode}</p>
              {z.centerLatitude != null && (
                <p>Centre: {z.centerLatitude.toFixed(5)}, {z.centerLongitude?.toFixed(5)} · r={z.radiusMeters}m</p>
              )}
            </div>
          </div>
        ))}
        {zones.length === 0 && (
          <p className="col-span-full rounded-xl border border-dashed border-navy-200 bg-white p-8 text-center text-sm text-navy-400">
            No geofence zones yet.
          </p>
        )}
      </div>
    </div>
  );
}
