'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearSession, getSession, type Session } from '@/lib/api';

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: '◈' },
  { href: '/facilities', label: 'Facilities', icon: '▦' },
  { href: '/geofences', label: 'Geofences', icon: '◎' },
  { href: '/navigate', label: 'Navigate', icon: '➤' },
  { href: '/parking', label: 'Parking', icon: 'P' },
  { href: '/visitors', label: 'Visitors', icon: 'V' },
  { href: '/staff', label: 'Staff', icon: 'S' },
  { href: '/assets', label: 'Assets', icon: 'A' },
  { href: '/tenants', label: 'Tenants', icon: 'T' },
  { href: '/events', label: 'Events', icon: 'E' },
  { href: '/security', label: 'Security', icon: '!' },
  { href: '/analytics', label: 'Analytics', icon: 'A' },
  { href: '/promotions', label: 'Promotions', icon: 'P' },
  { href: '/billing', label: 'Billing', icon: '$' },
  { href: '/zone-events', label: 'Live Events', icon: '≋' },
  { href: '/users', label: 'Users & Roles', icon: '◉' },
  { href: '/audit', label: 'Audit Log', icon: '≡' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSessionState] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace('/login');
      return;
    }
    setSessionState(s);
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal border-t-transparent" />
      </div>
    );
  }

  const logout = () => {
    clearSession();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-screen bg-cloud">
      <aside className="flex w-60 flex-col bg-navy-950 text-white">
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-geo to-teal font-bold">
            M
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">MindsEYE</p>
            <p className="text-[10px] uppercase tracking-widest text-teal">Geo Intelligence</p>
          </div>
        </div>

        <nav className="mt-2 flex-1 space-y-1 px-3">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  active
                    ? 'bg-geo/20 text-white'
                    : 'text-navy-200 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="w-5 text-center text-teal">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="truncate text-xs text-navy-200">{session?.user.email}</p>
          <p className="text-[10px] uppercase tracking-wide text-teal">{session?.user.role}</p>
          <button
            onClick={logout}
            className="mt-3 w-full rounded-lg border border-white/10 px-3 py-1.5 text-xs text-navy-200 hover:bg-white/5"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <header className="border-b border-navy-100 bg-white px-8 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-geo">
            MindsEYE Cr8tive Ltd.
          </p>
          <h1 className="text-lg font-bold text-navy-950">
            See spaces. Understand movement. Manage intelligently.
          </h1>
        </header>
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
