'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Plan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  interval: string;
  maxFacilities: number;
  maxUsers: number;
  maxZones: number;
  features: string[];
}

interface Subscription {
  id: string;
  status: string;
  currentPeriodEnd: string;
  plan: Plan;
}

interface Invoice {
  id: string;
  number: string;
  amountMinor: number;
  currency: string;
  status: string;
  issuedAt: string;
  paidAt: string | null;
  subscription?: { plan?: Plan };
}

interface Usage {
  plan: { code: string; name: string; features: string[] };
  limits: { maxFacilities: number; maxUsers: number; maxZones: number };
  usage: { facilities: number; users: number; zones: number };
  subscription: Subscription | null;
}

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

const input =
  'w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm focus:border-geo focus:outline-none';
const btn =
  'rounded-lg bg-geo px-4 py-2 text-sm font-semibold text-white hover:bg-geo-dark disabled:opacity-50';

function money(minor: number, currency: string) {
  return `${currency} ${(minor / 100).toLocaleString()}`;
}

export default function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKey, setNewKey] = useState<{ name: string; plaintext: string } | null>(null);
  const [keyName, setKeyName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, u, i, k] = await Promise.all([
        api.get<Plan[]>('/billing/plans'),
        api.get<Usage>('/billing/usage'),
        api.get<Invoice[]>('/billing/invoices'),
        api.get<ApiKey[]>('/enterprise/keys').catch(() => [] as ApiKey[]),
      ]);
      setPlans(p);
      setUsage(u);
      setInvoices(i);
      setKeys(k);
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load billing');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null);
    setErr(null);
    try {
      await fn();
      if (ok) setMsg(ok);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Action failed');
    }
  };

  const createKey = () =>
    act(async () => {
      const res = await api.post<ApiKey & { key: string }>('/enterprise/keys', {
        name: keyName || 'API key',
        scopes: ['analytics:read', 'geofences:read'],
      });
      setNewKey({ name: res.name, plaintext: res.key });
      setKeyName('');
    }, 'API key created — copy it now, it will not be shown again.');

  const sub = usage?.subscription ?? null;
  const currentPlanCode = usage?.plan.code;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-950">Billing & Plans</h2>
        <p className="text-sm text-navy-400">
          Subscription plans, usage limits, invoices and enterprise API keys.
        </p>
      </div>

      {msg && <p className="rounded-lg bg-teal/10 px-4 py-3 text-sm text-teal-dark">{msg}</p>}
      {err && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{err}</p>}
      {newKey && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-800">
            New API key for “{newKey.name}” — store it securely:
          </p>
          <code className="mt-2 block break-all rounded bg-white px-3 py-2 text-xs text-navy-950">
            {newKey.plaintext}
          </code>
        </div>
      )}

      {/* Current plan + usage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Current plan</h3>
          {sub ? (
            <div className="mt-3 space-y-1 text-sm">
              <p className="text-lg font-bold text-geo">{sub.plan.name}</p>
              <p className="text-navy-500">
                Status: <span className="font-medium">{sub.status}</span> · Renews{' '}
                {new Date(sub.currentPeriodEnd).toLocaleDateString()}
              </p>
              <p className="text-navy-500">
                {money(sub.plan.priceMinor, sub.plan.currency)}/{sub.plan.interval}
              </p>
              <button
                className="mt-3 text-xs font-medium text-red-600 hover:underline"
                onClick={() => act(() => api.post('/billing/cancel'), 'Subscription cancelled.')}
              >
                Cancel subscription
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-navy-400">
              No active subscription — starter limits apply.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-navy-950">Usage vs limits</h3>
          {usage && (
            <div className="mt-3 space-y-3">
              {(
                [
                  ['Facilities', usage.usage.facilities, usage.limits.maxFacilities],
                  ['Users', usage.usage.users, usage.limits.maxUsers],
                  ['Geofence zones', usage.usage.zones, usage.limits.maxZones],
                ] as const
              ).map(([label, used, max]) => (
                <div key={label}>
                  <div className="flex justify-between text-xs text-navy-500">
                    <span>{label}</span>
                    <span>
                      {used} / {max}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-cloud">
                    <div
                      className={`h-2 rounded-full ${used / max > 0.9 ? 'bg-red-500' : 'bg-geo'}`}
                      style={{ width: `${Math.min(100, (used / Math.max(1, max)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Plans */}
      <div>
        <h3 className="mb-3 text-sm font-bold text-navy-950">Plans</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`rounded-xl border bg-white p-5 shadow-sm ${
                currentPlanCode === p.code ? 'border-geo ring-1 ring-geo/30' : 'border-navy-100'
              }`}
            >
              <p className="text-base font-bold text-navy-950">{p.name}</p>
              <p className="mt-1 text-2xl font-bold text-geo">
                {p.priceMinor === 0 ? 'Free' : money(p.priceMinor, p.currency)}
                {p.priceMinor > 0 && (
                  <span className="text-xs font-normal text-navy-400">/{p.interval}</span>
                )}
              </p>
              {p.description && <p className="mt-1 text-xs text-navy-400">{p.description}</p>}
              <ul className="mt-3 space-y-1 text-xs text-navy-500">
                <li>{p.maxFacilities} facility{p.maxFacilities === 1 ? '' : 'ies'}</li>
                <li>{p.maxUsers} users</li>
                <li>{p.maxZones} geofence zones</li>
              </ul>
              <button
                className={`${btn} mt-4 w-full`}
                disabled={currentPlanCode === p.code}
                onClick={() =>
                  act(
                    () => api.post('/billing/subscribe', { planCode: p.code }),
                    `Subscribed to ${p.name} — pay the open invoice to activate.`,
                  )
                }
              >
                {currentPlanCode === p.code ? 'Current plan' : 'Choose plan'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Invoices */}
      <div className="overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm">
        <div className="border-b border-navy-100 px-5 py-3">
          <h3 className="text-sm font-bold text-navy-950">Invoices</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-5 py-3">Number</th>
              <th className="px-5 py-3">Plan</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Issued</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="px-5 py-2 font-medium text-navy-950">{inv.number}</td>
                <td className="px-5 py-2 text-navy-500">{inv.subscription?.plan?.name ?? '—'}</td>
                <td className="px-5 py-2 text-navy-500">
                  {money(inv.amountMinor, inv.currency)}
                </td>
                <td className="px-5 py-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      inv.status === 'paid'
                        ? 'bg-teal/10 text-teal-dark'
                        : inv.status === 'open'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-cloud text-navy-400'
                    }`}
                  >
                    {inv.status}
                  </span>
                </td>
                <td className="px-5 py-2 text-navy-500">
                  {new Date(inv.issuedAt).toLocaleDateString()}
                </td>
                <td className="px-5 py-2 text-right">
                  {inv.status === 'open' && (
                    <div className="flex justify-end gap-3">
                      <button
                        className="text-xs font-medium text-navy-400 hover:underline"
                        title="Record a manual/bank payment"
                        onClick={() =>
                          act(
                            () =>
                              api.post(`/billing/invoices/${inv.id}/pay`, {
                                provider: 'manual',
                              }),
                            'Invoice paid — subscription activated.',
                          )
                        }
                      >
                        Mark paid
                      </button>
                      <button
                        className="text-xs font-semibold text-teal-dark hover:underline"
                        title="Simulated MTN MoMo charge — settles in ~8s (demo)"
                        onClick={() =>
                          act(async () => {
                            await api.post(`/billing/invoices/${inv.id}/pay`, {
                              provider: 'sandbox_momo',
                            });
                            setTimeout(() => void load(), 10_000);
                          }, 'MoMo prompt sent — invoice settles automatically in ~8s (simulated).')
                        }
                      >
                        Pay via MoMo (demo)
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-navy-400">
                  No invoices yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Enterprise API keys */}
      <div className="rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-navy-950">Enterprise API keys</h3>
            <p className="mt-1 text-xs text-navy-400">
              Machine-to-machine access via the <code>x-api-key</code> header.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              className={`${input} w-48`}
              placeholder="Key name"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
            />
            <button className={btn} onClick={() => void createKey()}>
              Create key
            </button>
          </div>
        </div>
        <table className="mt-4 w-full text-sm">
          <thead className="bg-cloud text-left text-xs uppercase tracking-wide text-navy-400">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Prefix</th>
              <th className="px-3 py-2">Scopes</th>
              <th className="px-3 py-2">Last used</th>
              <th className="px-3 py-2">Expires</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {keys.map((k) => (
              <tr key={k.id}>
                <td className="px-3 py-2 font-medium text-navy-950">{k.name}</td>
                <td className="px-3 py-2 font-mono text-xs text-navy-500">{k.prefix}…</td>
                <td className="px-3 py-2 text-navy-500">{k.scopes.join(', ')}</td>
                <td className="px-3 py-2 text-navy-500">
                  {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : 'never'}
                </td>
                <td className="px-3 py-2 text-navy-500">
                  {k.expiresAt ? new Date(k.expiresAt).toLocaleDateString() : '—'}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      k.revokedAt ? 'bg-cloud text-navy-400' : 'bg-teal/10 text-teal-dark'
                    }`}
                  >
                    {k.revokedAt ? 'revoked' : 'active'}
                  </span>
                </td>
                <td className="px-3 py-2 text-right">
                  {!k.revokedAt && (
                    <button
                      className="mr-3 text-xs font-medium text-red-600 hover:underline"
                      onClick={() =>
                        act(() => api.delete(`/enterprise/keys/${k.id}`), 'API key revoked.')
                      }
                    >
                      Revoke
                    </button>
                  )}
                  <button
                    className="text-xs font-medium text-geo hover:underline"
                    onClick={() =>
                      act(async () => {
                        const res = await api.post<{ key: string }>(
                          `/enterprise/keys/${k.id}/rotate`,
                          {},
                        );
                        setNewKey({ name: k.name, plaintext: res.key });
                      }, 'Key rotated — copy the new key now.')
                    }
                  >
                    Rotate
                  </button>
                </td>
              </tr>
            ))}
            {keys.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-navy-400">
                  No API keys yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
