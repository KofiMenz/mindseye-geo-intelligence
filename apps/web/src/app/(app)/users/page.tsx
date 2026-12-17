'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface OrgUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';

const ASSIGNABLE_ROLES = [
  'org_admin', 'org_manager', 'facility_manager', 'security_officer', 'analyst', 'staff', 'visitor',
];

export default function UsersPage() {
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    email: '', password: '', firstName: '', lastName: '', role: 'staff',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await api.get<OrgUser[]>('/org/users'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post('/org/users', form);
      setShowForm(false);
      setForm({ email: '', password: '', firstName: '', lastName: '', role: 'staff' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to invite user');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u: OrgUser) => {
    try {
      await api.patch(`/org/users/${u.id}/status`, { isActive: !u.isActive });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Users & Roles</h2>
          <p className="text-sm text-navy-400">Tenant-scoped accounts with role-based permissions.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark">
          {showForm ? 'Cancel' : 'Invite user'}
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={invite} className="grid grid-cols-1 gap-3 rounded-xl border border-navy-100 bg-white p-5 md:grid-cols-3">
          <input className={input} placeholder="First name" value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
          <input className={input} placeholder="Last name" value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
          <input className={input} type="email" placeholder="Email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className={input} type="password" placeholder="Temporary password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={8} required />
          <select className={input} value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {ASSIGNABLE_ROLES.map((r) => (
              <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <button disabled={saving} className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? 'Inviting…' : 'Invite'}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Last login</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-3">
                  <p className="font-medium text-navy-950">{u.firstName} {u.lastName}</p>
                  <p className="text-xs text-navy-400">{u.email}</p>
                </td>
                <td className="px-5 py-3 capitalize text-navy-600">{u.role.replace(/_/g, ' ')}</td>
                <td className="px-5 py-3 text-navy-500">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${u.isActive ? 'bg-teal/10 text-teal-dark' : 'bg-red-50 text-red-600'}`}>
                    {u.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <button onClick={() => void toggleActive(u)}
                    className="text-xs font-medium text-geo hover:underline">
                    {u.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
