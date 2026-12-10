import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { disableAction } from '@/features/admin/actions';
import { DeleteUser, ResendVerification } from '@/features/admin/UserForms';
import { ADMIN_STATUS_LABELS } from '@/features/support/tickets';
import { requireAdmin } from '@/server/session';
import { listTicketsForUser } from '@/server/tickets';
import { getUser } from '@/server/users';

export const metadata: Metadata = { title: 'Account' };

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});
const PROVIDERS: Record<string, string> = {
  password: 'Email and password',
  'google.com': 'Google',
};

export default async function UserPage({ params }: PageProps<'/users/[uid]'>) {
  await requireAdmin();
  const user = await getUser((await params).uid);
  if (!user) notFound();
  const { account } = user;
  const tickets = await listTicketsForUser(account.uid);
  const rows: [string, string][] = [
    ['Email', account.email],
    ['Name', account.displayName || '—'],
    ['Email verified', account.emailVerified ? 'Yes' : 'No'],
    ['Sign-in methods', account.providers.map((p) => PROVIDERS[p] ?? p).join(', ') || '—'],
    ['Two-step sign-in', user.twoFactorEnabled ? 'On' : 'Off'],
    ['Finished onboarding', user.hasProfile ? 'Yes' : 'No'],
    ['Created', `${dateFormat.format(account.createdAt)} UTC`],
    ['Last sign-in', account.lastSignInAt ? `${dateFormat.format(account.lastSignInAt)} UTC` : '—'],
    ['Status', account.disabled ? 'Disabled' : 'Active'],
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <p>
        <Link href="/users" className="text-emerald-700 underline">
          Users
        </Link>
      </p>
      <h1 className="text-3xl">{account.displayName || account.email}</h1>
      <Card>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">
          Financial records are encrypted with the person&apos;s own key and cannot be viewed here.
        </p>
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl">Actions</h2>
        {!account.emailVerified && <ResendVerification uid={account.uid} />}
        <form action={disableAction}>
          <input type="hidden" name="uid" value={account.uid} />
          <input type="hidden" name="disabled" value={String(!account.disabled)} />
          <Button type="submit" variant="secondary">
            {account.disabled ? 'Enable sign-in' : 'Disable sign-in and end sessions'}
          </Button>
        </form>
      </Card>
      <Card className="space-y-3">
        <h2 className="text-xl">Support tickets</h2>
        {tickets.length === 0 ? (
          <p className="text-muted">None.</p>
        ) : (
          <ul className="divide-y divide-sand">
            {tickets.map((t) => (
              <li key={t.id} className="flex justify-between gap-4 py-2">
                <Link href={`/tickets/${t.id}`} className="text-emerald-800 underline">
                  {t.subject}
                </Link>
                <span className="text-sm text-muted">{ADMIN_STATUS_LABELS[t.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="space-y-4 border-danger/40">
        <h2 className="text-xl">Delete account</h2>
        <DeleteUser uid={account.uid} email={account.email} />
      </Card>
    </div>
  );
}
