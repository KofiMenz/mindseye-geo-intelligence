'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface StaffMember {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  profile: {
    employeeId: string | null;
    department: string | null;
    position: string | null;
    attendanceConsent: boolean;
  } | null;
}

interface AttendanceRecord {
  id: string;
  method: string;
  checkedInAt: string;
  checkedOutAt: string | null;
  notes: string | null;
  user?: { firstName: string; lastName: string; email: string };
  facility?: { name: string } | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: '', department: '', position: '' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [myOpen, setMyOpen] = useState<AttendanceRecord | null>(null);

  const load = useCallback(async () => {
    try {
      const me = await api.get<{ id: string }>('/auth/me');
      const [s, r, mine] = await Promise.all([
        api.get<StaffMember[]>('/staff'),
        api.get<AttendanceRecord[]>('/attendance?take=50'),
        api.get<AttendanceRecord[]>(`/attendance?userId=${me.id}&take=50`),
      ]);
      setStaff(s);
      setRecords(r);
      setMyOpen(mine.find((x) => !x.checkedOutAt) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff data');
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 30000);
    return () => clearInterval(t);
  }, [load]);

  const saveProfile = async (userId: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.put(`/staff/${userId}/profile`, form);
      setNotice('Staff profile saved');
      setEditId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const checkIn = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/attendance/check-in', { method: 'manual' });
      setNotice('Checked in');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in failed — consent required');
    } finally {
      setBusy(false);
    }
  };

  const checkOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.post('/attendance/check-out', {});
      setNotice('Checked out');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-out failed');
    } finally {
      setBusy(false);
    }
  };

  const hours = (r: AttendanceRecord) => {
    if (!r.checkedOutAt) return '—';
    const ms = new Date(r.checkedOutAt).getTime() - new Date(r.checkedInAt).getTime();
    return `${(ms / 3_600_000).toFixed(1)}h`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Staff & Attendance</h2>
          <p className="text-sm text-navy-400">Directory, profiles and consent-based attendance.</p>
        </div>
        {myOpen ? (
          <button onClick={() => void checkOut()} disabled={busy}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
            Check out
          </button>
        ) : (
          <button onClick={() => void checkIn()} disabled={busy}
            className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            Check in
          </button>
        )}
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{notice}</p>}
      {myOpen && (
        <p className="rounded-lg bg-geo/10 px-4 py-3 text-sm text-geo">
          You are checked in since {new Date(myOpen.checkedInAt).toLocaleTimeString()} ({myOpen.method}).
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Employee ID</th>
              <th className="px-5 py-3">Department</th>
              <th className="px-5 py-3">Position</th>
              <th className="px-5 py-3">Attendance consent</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="px-5 py-3">
                  <p className="font-medium text-navy-950">{s.firstName} {s.lastName}</p>
                  <p className="text-xs text-navy-400">{s.email}</p>
                </td>
                <td className="px-5 py-3 text-navy-500">{s.role}</td>
                {editId === s.id ? (
                  <>
                    <td className="px-5 py-3"><input className={input} value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} /></td>
                    <td className="px-5 py-3"><input className={input} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></td>
                    <td className="px-5 py-3"><input className={input} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></td>
                    <td className="px-5 py-3" colSpan={2}>
                      <button onClick={() => void saveProfile(s.id)} disabled={busy}
                        className="text-xs font-semibold text-geo hover:underline disabled:opacity-50">Save</button>
                      <button onClick={() => setEditId(null)} className="ml-3 text-xs text-navy-400 hover:underline">Cancel</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-5 py-3 text-navy-500">{s.profile?.employeeId ?? '—'}</td>
                    <td className="px-5 py-3 text-navy-500">{s.profile?.department ?? '—'}</td>
                    <td className="px-5 py-3 text-navy-500">{s.profile?.position ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${s.profile?.attendanceConsent ? 'bg-teal/10 text-teal-dark' : 'bg-navy-100 text-navy-500'}`}>
                        {s.profile?.attendanceConsent ? 'consented' : 'not consented'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => {
                        setEditId(s.id);
                        setForm({
                          employeeId: s.profile?.employeeId ?? '',
                          department: s.profile?.department ?? '',
                          position: s.profile?.position ?? '',
                        });
                      }} className="text-xs font-medium text-geo hover:underline">Edit</button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <div className="border-b border-navy-100 px-5 py-3">
          <h3 className="text-sm font-bold text-navy-950">Recent attendance</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Staff</th>
              <th className="px-5 py-3">Facility</th>
              <th className="px-5 py-3">Method</th>
              <th className="px-5 py-3">In</th>
              <th className="px-5 py-3">Out</th>
              <th className="px-5 py-3">Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {records.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-medium text-navy-950">
                  {r.user ? `${r.user.firstName} ${r.user.lastName}` : '—'}
                </td>
                <td className="px-5 py-3 text-navy-500">{r.facility?.name ?? '—'}</td>
                <td className="px-5 py-3 text-navy-500">{r.method}</td>
                <td className="px-5 py-3 text-navy-500">{new Date(r.checkedInAt).toLocaleString()}</td>
                <td className="px-5 py-3 text-navy-500">{r.checkedOutAt ? new Date(r.checkedOutAt).toLocaleString() : 'open'}</td>
                <td className="px-5 py-3">{hours(r)}</td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-8 text-center text-navy-400">No attendance records yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
