'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { notifyAuthChange, send, useAuth } from '@/lib/client';

const links = [['/overview', 'Overview'], ['/report', 'Report an issue'], ['/community', 'Community']];

export default function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const path = usePathname();
  const { user, ready } = useAuth();

  async function logout() {
    await send('/api/auth/logout', {}).catch(() => null);
    notifyAuthChange();
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="flex flex-col justify-between border-b border-mist p-4 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div>
          <Link href="/" className="font-display text-xl font-bold text-olive">CIVICCLEAN</Link>
          <nav className="mt-4 flex gap-2 overflow-x-auto md:flex-col">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className={`whitespace-nowrap rounded-xl px-4 py-3 font-medium ${path === href ? 'bg-forest text-white' : ''}`}>{label}</Link>
            ))}
          </nav>
        </div>

        <div className="mt-4 space-y-2 border-t border-mist pt-4">
          <div className="rounded-xl bg-mist/60 px-3 py-2 text-xs">
            {!ready ? (
              <p className="text-ink/70">Checking account…</p>
            ) : user ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <b className="truncate text-sm text-ink">{user.name}</b>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold uppercase text-olive">{user.role}</span>
                </div>
                <p className="truncate text-ink/70">{user.email}</p>
              </>
            ) : (
              <p className="text-ink/70">Not signed in (Guest mode)</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 md:flex-col">
            <Link href="/login" className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium ${path === '/login' ? 'bg-forest text-white' : 'border border-mist bg-white'}`}>
              {user ? 'Change user login' : 'Sign in / Switch user'}
            </Link>
            <Link href="/login?mode=register" className="whitespace-nowrap rounded-xl border border-mist bg-white px-3 py-2 text-sm font-medium">
              Create email account
            </Link>
            {user && (
              <button type="button" onClick={logout} className="whitespace-nowrap rounded-xl border border-mist bg-white px-3 py-2 text-left text-sm font-medium text-clay">
                Sign out
              </button>
            )}
            <Link href="/admin" className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium ${path === '/admin' ? 'bg-forest text-white' : 'bg-mist/70 text-forest'}`}>
              Admin
            </Link>
          </div>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-5xl space-y-6 p-6 md:p-10">
        <h1 className="font-display text-4xl">{title}</h1>
        {children}
      </main>
    </div>
  );
}
