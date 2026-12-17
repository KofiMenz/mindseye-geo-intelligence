'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface AuditLog {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  userId: string | null;
  ip: string | null;
  createdAt: string;
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLogs(await api.get<AuditLog[]>('/audit-logs?take=100'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit log');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-950">Audit Log</h2>
        <p className="text-sm text-navy-400">Immutable record of administrative and sensitive actions.</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Time</th>
              <th className="px-5 py-3">Action</th>
              <th className="px-5 py-3">Entity</th>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-5 py-3 text-navy-500">{new Date(l.createdAt).toLocaleString()}</td>
                <td className="px-5 py-3 font-mono text-xs text-navy-700">{l.action}</td>
                <td className="px-5 py-3 text-navy-500">{l.entityType ?? '—'}</td>
                <td className="px-5 py-3 font-mono text-xs text-navy-500">{l.userId?.slice(0, 8) ?? '—'}</td>
                <td className="px-5 py-3 text-navy-500">{l.ip ?? '—'}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-navy-400">No audit entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
