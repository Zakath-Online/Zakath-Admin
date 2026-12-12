import type { Metadata } from 'next';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { contactedAction, removeWaitlistAction } from '@/features/admin/actions';
import { requireAdmin } from '@/server/session';
import { listWaitlist } from '@/server/waitlist';

export const metadata: Metadata = { title: 'Waitlist' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export default async function WaitlistPage({ searchParams }: PageProps<'/waitlist'>) {
  await requireAdmin();
  const q = String((await searchParams).q ?? '')
    .trim()
    .toLowerCase();
  const all = await listWaitlist();
  const entries = q
    ? all.filter((e) => e.name.toLowerCase().includes(q) || e.email.includes(q))
    : all;
  const contacted = all.filter((e) => e.contactedAt).length;
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Waitlist</h1>
          <p className="mt-1 text-muted">
            {all.length} people · {contacted} contacted
          </p>
        </div>
        <a
          href="/waitlist/export"
          className="inline-flex min-h-11 items-center rounded-lg border border-emerald-900 px-5 py-2.5 text-sm font-semibold text-emerald-900 no-underline hover:bg-emerald-50"
        >
          Download CSV
        </a>
      </div>
      <form method="get" className="flex max-w-md items-end gap-3">
        <TextField
          id="q"
          name="q"
          label="Search name or email"
          defaultValue={q}
          className="flex-1"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      <Card className="relative overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand text-muted">
            <tr>
              <th className="p-3 font-medium">Name</th>
              <th className="p-3 font-medium">Email</th>
              <th className="p-3 font-medium">Phone</th>
              <th className="p-3 font-medium">Joined</th>
              <th className="p-3 font-medium">Contacted</th>
              <th className="p-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="p-3">{e.name}</td>
                <td className="p-3">{e.email}</td>
                <td className="p-3 whitespace-nowrap tabular-nums">{e.phone ?? '—'}</td>
                <td className="p-3">{dateFormat.format(e.createdAt)}</td>
                <td className="p-3">
                  <form action={contactedAction}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="contacted" value={String(!e.contactedAt)} />
                    <button type="submit" className="text-emerald-800 underline">
                      {e.contactedAt
                        ? `Yes, ${dateFormat.format(e.contactedAt)}`
                        : 'Mark contacted'}
                    </button>
                  </form>
                </td>
                <td className="p-3">
                  <form action={removeWaitlistAction}>
                    <input type="hidden" name="id" value={e.id} />
                    <button type="submit" className="text-danger underline">
                      Remove
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length === 0 && <p className="p-6 text-muted">No entries.</p>}
      </Card>
    </div>
  );
}
