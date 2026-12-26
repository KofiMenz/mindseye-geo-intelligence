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
  const [drawMode, setDrawMode] = useState(false);
  const [points, setPoints] = useState<{ lat: number; lng: number }[]>([]);

  // Fixed ~1km demo canvas centred on Accra; equirectangular projection.
  const CANVAS_W = 640;
  const CANVAS_H = 400;
  const CENTER = { lat: 5.6037, lng: -0.1870 };
  const LAT_SPAN = 0.009;
  const LNG_SPAN = 0.012;

  const toXY = (lat: number, lng: number) => ({
    x: ((lng - (CENTER.lng - LNG_SPAN / 2)) / LNG_SPAN) * CANVAS_W,
    y: (1 - (lat - (CENTER.lat - LAT_SPAN / 2)) / LAT_SPAN) * CANVAS_H,
  });
  const toLatLng = (x: number, y: number) => ({
    lat: CENTER.lat - LAT_SPAN / 2 + (1 - y / CANVAS_H) * LAT_SPAN,
    lng: CENTER.lng - LNG_SPAN / 2 + (x / CANVAS_W) * LNG_SPAN,
  });
  const polygonGeoJson = points.length >= 3
    ? {
        type: 'Polygon',
        coordinates: [
          [...points.map((p) => [p.lng, p.lat]), [points[0].lng, points[0].lat]],
        ],
      }
    : null;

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
        ...(drawMode && polygonGeoJson ? { polygonGeoJson } : {}),
      });
      setShowForm(false);
      setDrawMode(false);
      setPoints([]);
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
              <button
                type="button"
                onClick={() => { setDrawMode(!drawMode); setPoints([]); }}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold md:col-span-3 md:w-56 ${drawMode ? 'border-geo bg-geo/10 text-geo-dark' : 'border-navy-100 text-navy-500 hover:border-geo'}`}
              >
                {drawMode ? 'Using drawn polygon — click to switch back' : 'Draw polygon on map (demo)'}
              </button>
              {drawMode ? (
                <div className="space-y-2 md:col-span-3">
                  <svg
                    viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
                    className="w-full cursor-crosshair rounded-lg border border-navy-100 bg-cloud"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
                      const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
                      setPoints((p) => [...p, toLatLng(x, y)]);
                    }}
                  >
                    {Array.from({ length: 9 }, (_, i) => (
                      <line key={`v${i}`} x1={(CANVAS_W / 8) * i} y1={0} x2={(CANVAS_W / 8) * i} y2={CANVAS_H} stroke="#e2e8f0" strokeWidth="1" />
                    ))}
                    {Array.from({ length: 6 }, (_, i) => (
                      <line key={`h${i}`} x1={0} y1={(CANVAS_H / 5) * i} x2={CANVAS_W} y2={(CANVAS_H / 5) * i} stroke="#e2e8f0" strokeWidth="1" />
                    ))}
                    {polygonGeoJson && (
                      <polygon
                        points={points.map((p) => { const xy = toXY(p.lat, p.lng); return `${xy.x},${xy.y}`; }).join(' ')}
                        fill="rgba(8,121,209,0.15)" stroke="#0879D1" strokeWidth="2"
                      />
                    )}
                    {points.map((p, i) => {
                      const xy = toXY(p.lat, p.lng);
                      return <circle key={i} cx={xy.x} cy={xy.y} r="5" fill="#16B89A" stroke="#fff" strokeWidth="2" />;
                    })}
                  </svg>
                  <div className="flex items-center gap-3 text-xs text-navy-500">
                    <span>{points.length} point{points.length === 1 ? '' : 's'} — click to add vertices (min 3)</span>
                    <button type="button" onClick={() => setPoints((p) => p.slice(0, -1))} className="font-semibold text-red-500 hover:underline">Undo</button>
                  </div>
                </div>
              ) : (
                <>
                  <input className={input} placeholder="Latitude" value={form.centerLatitude}
                    onChange={(e) => setForm({ ...form, centerLatitude: e.target.value })} />
                  <input className={input} placeholder="Longitude" value={form.centerLongitude}
                    onChange={(e) => setForm({ ...form, centerLongitude: e.target.value })} />
                  <input className={input} placeholder="Radius (metres)" value={form.radiusMeters}
                    onChange={(e) => setForm({ ...form, radiusMeters: e.target.value })} />
                </>
              )}
            </>
          ) : null}
          <button disabled={saving || (drawMode && !polygonGeoJson)} className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 md:col-span-3 md:w-40">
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
