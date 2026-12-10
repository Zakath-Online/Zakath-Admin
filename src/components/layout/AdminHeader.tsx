import Link from 'next/link';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { getAdmin } from '@/server/session';
import { Logo } from './Logo';

const nav = [
  { href: '/', label: 'Inbox' },
  { href: '/users', label: 'Users' },
  { href: '/waitlist', label: 'Waitlist' },
  { href: '/audit', label: 'Audit' },
] as const;

export async function AdminHeader() {
  const admin = await getAdmin();
  return (
    <header className="border-b border-sand bg-ivory">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="rounded bg-emerald-900 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-ivory">
            Diwan
          </span>
        </div>
        {admin && (
          <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink no-underline hover:bg-emerald-50"
              >
                {item.label}
              </Link>
            ))}
            <SignOutButton />
          </nav>
        )}
      </div>
    </header>
  );
}
