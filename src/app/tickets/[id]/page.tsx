import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { statusAction } from '@/features/admin/actions';
import { NoteForm, ReplyForm } from '@/features/admin/TicketForms';
import {
  ADMIN_STATUS_LABELS,
  TICKET_CATEGORIES,
  type TicketStatus,
} from '@/features/support/tickets';
import { cn } from '@/lib/cn';
import { requireAdmin } from '@/server/session';
import { getTicket } from '@/server/tickets';

export const metadata: Metadata = { title: 'Ticket' };

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export default async function TicketPage({ params }: PageProps<'/tickets/[id]'>) {
  await requireAdmin();
  const found = await getTicket((await params).id);
  if (!found) notFound();
  const { ticket, messages } = found;
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <p>
          <Link href="/" className="text-emerald-700 underline">
            Inbox
          </Link>
        </p>
        <h1 className="text-3xl">{ticket.subject}</h1>
        <ol className="space-y-4">
          {messages.map((m) => (
            <li key={m.id}>
              <Card
                className={cn(
                  m.internal && 'border-gold-500/50 bg-gold-400/10',
                  m.author === 'admin' && !m.internal && 'border-emerald-700/40 bg-emerald-50',
                )}
              >
                <p className="text-sm font-semibold">
                  {m.internal
                    ? `Note by ${m.authorName}`
                    : m.author === 'admin'
                      ? `${m.authorName} (team)`
                      : ticket.name}
                  <span className="font-normal text-muted">
                    {' '}
                    · {timeFormat.format(m.createdAt)} UTC
                  </span>
                </p>
                <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
              </Card>
            </li>
          ))}
        </ol>
        <Card>
          <ReplyForm ticketId={ticket.id} toEmail={ticket.email} />
        </Card>
        <Card>
          <NoteForm ticketId={ticket.id} />
        </Card>
      </div>
      <aside className="space-y-4">
        <Card className="space-y-2 text-sm">
          <h2 className="text-lg">Details</h2>
          <p>
            <strong>From:</strong> {ticket.name} &lt;{ticket.email}&gt;
          </p>
          <p>
            <strong>Topic:</strong> {TICKET_CATEGORIES.find((c) => c.id === ticket.category)?.label}
          </p>
          <p>
            <strong>Via:</strong> {ticket.source === 'app' ? 'Hawl' : 'website'}
          </p>
          <p>
            <strong>Opened:</strong> {timeFormat.format(ticket.createdAt)} UTC
          </p>
          <p>
            <strong>Status:</strong> {ADMIN_STATUS_LABELS[ticket.status]}
          </p>
          {ticket.uid && (
            <p>
              <Link href={`/users/${ticket.uid}`} className="text-emerald-700 underline">
                View account
              </Link>
            </p>
          )}
        </Card>
        <Card className="space-y-2">
          <h2 className="text-lg">Set status</h2>
          {(['open', 'waiting', 'resolved'] as TicketStatus[])
            .filter((s) => s !== ticket.status)
            .map((s) => (
              <form key={s} action={statusAction}>
                <input type="hidden" name="ticketId" value={ticket.id} />
                <input type="hidden" name="status" value={s} />
                <Button type="submit" variant="secondary" className="w-full">
                  {ADMIN_STATUS_LABELS[s]}
                </Button>
              </form>
            ))}
        </Card>
      </aside>
    </div>
  );
}
