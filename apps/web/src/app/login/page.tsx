'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setSession } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    orgName: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session =
        mode === 'login'
          ? await api.login(form.email, form.password)
          : await api.register({
              email: form.email,
              password: form.password,
              firstName: form.firstName,
              lastName: form.lastName,
              orgName: form.orgName || undefined,
            });
      setSession(session);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const input =
    'w-full rounded-lg border border-navy-100 bg-white px-4 py-2.5 text-sm text-navy-950 placeholder-navy-300 focus:border-geo focus:outline-none focus:ring-2 focus:ring-geo/20';

  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-geo to-teal text-2xl font-bold text-white">
            M
          </div>
          <h1 className="text-2xl font-bold text-white">MindsEYE Geo Intelligence</h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-teal">
            See spaces. Understand movement. Manage intelligently.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-2xl">
          <div className="mb-6 flex rounded-lg bg-cloud p-1 text-sm font-medium">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 rounded-md py-2 transition ${
                  mode === m ? 'bg-navy-950 text-white shadow' : 'text-navy-500'
                }`}
              >
                {m === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  className={input}
                  placeholder="First name"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  required
                />
                <input
                  className={input}
                  placeholder="Last name"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  required
                />
              </div>
            )}
            {mode === 'register' && (
              <input
                className={input}
                placeholder="Organisation name (e.g. Accra Mall Ltd)"
                value={form.orgName}
                onChange={(e) => setForm({ ...form, orgName: e.target.value })}
              />
            )}
            <input
              className={input}
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              className={input}
              type="password"
              placeholder={mode === 'register' ? 'Password (min 8 chars)' : 'Password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={mode === 'register' ? 8 : undefined}
              required
            />

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-geo py-2.5 text-sm font-semibold text-white transition hover:bg-geo-dark disabled:opacity-50"
            >
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create organisation'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-navy-300">
          © {new Date().getFullYear()} MindsEYE Cr8tive Ltd. · Ghana Data Protection Act 2012 (Act 843) compliant
        </p>
      </div>
    </main>
  );
}
