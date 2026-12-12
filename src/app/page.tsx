import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import {
  ADMIN_STATUS_LABELS,
  TICKET_CATEGORIES,
  type TicketStatus,
} from '@/features/support/tickets';
import { cn } from '@/lib/cn';
import { requireAdmin } from '@/server/session';
import { listTickets } from '@/server/tickets';

export const metadata: Metadata = { title: 'Inbox' };

const TABS: (TicketStatus | 'all')[] = ['new', 'open', 'waiting', 'resolved', 'all'];
const tabLabel = (t: TicketStatus | 'all') => (t === 'all' ? 'All' : ADMIN_STATUS_LABELS[t]);
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export default async function InboxPage({ searchParams }: PageProps<'/'>) {
  await requireAdmin();
  const requested = (await searchParams).status;
  const status = TABS.find((t) => t === requested) ?? 'new';
  const tickets = await listTickets(status);
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Inbox</h1>
      <nav aria-label="Ticket status" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t}
            href={t === 'new' ? '/' : `/?status=${t}`}
            aria-current={t === status ? 'page' : undefined}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm no-underline',
              t === status
                ? 'border-emerald-900 bg-emerald-900 text-ivory'
                : 'border-sand text-ink hover:bg-emerald-50',
            )}
          >
            {tabLabel(t)}
          </Link>
        ))}
      </nav>
      <Card className="relative overflow-x-auto p-0">
        {tickets.length === 0 ? (
          <p className="p-6 text-muted">Nothing here.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand text-muted">
              <tr>
                <th className="p-3 font-medium">Subject</th>
                <th className="p-3 font-medium">From</th>
                <th className="p-3 font-medium">Topic</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Updated (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td className="p-3">
                    <Link
                      href={`/tickets/${t.id}`}
                      className="font-medium text-emerald-800 underline"
                    >
                      {t.subject}
                    </Link>
                  </td>
                  <td className="p-3">
                    {t.name}{' '}
                    <span className="text-muted">({t.source === 'app' ? 'Hawl' : 'website'})</span>
                  </td>
                  <td className="p-3">
                    {TICKET_CATEGORIES.find((c) => c.id === t.category)?.label}
                  </td>
                  <td className="p-3">{ADMIN_STATUS_LABELS[t.status]}</td>
                  <td className="p-3">{dateFormat.format(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
