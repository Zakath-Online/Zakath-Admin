import 'server-only';
import type { Ticket, TicketMessage, TicketStatus } from '@/features/support/tickets';
import { linkEmail, createEmailSender } from '@/server/email';
import { adminAuditWrite } from '@/server/admin-audit';
import { getFirebase } from '@/server/firebase';
import { assertId } from '@/server/ids';
import type { AdminUser } from '@/server/session';

type StoredTicket = Omit<Ticket, 'id'>;
type StoredMessage = Omit<TicketMessage, 'id'>;

const LIST_LIMIT = 200;

/** Tickets with a status, or all of them, most recently updated first. */
export async function listTickets(status: TicketStatus | 'all'): Promise<Ticket[]> {
  const { firestore } = await getFirebase();
  const docs = await firestore.query<StoredTicket>('', 'tickets', {
    ...(status === 'all' ? {} : { where: [['status', '==', status]] }),
    orderBy: [['updatedAt', 'desc']],
    limit: LIST_LIMIT,
  });
  return docs.map((d) => ({ id: d.id, ...d.data }));
}

export async function listTicketsForUser(uid: string): Promise<Ticket[]> {
  const { firestore } = await getFirebase();
  const docs = await firestore.query<StoredTicket>('', 'tickets', {
    where: [['uid', '==', uid]],
    orderBy: [['updatedAt', 'desc']],
  });
  return docs.map((d) => ({ id: d.id, ...d.data }));
}

/** A ticket with every message, internal notes included. */
export async function getTicket(id: string) {
  if (!assertId(id)) return undefined;
  const { firestore } = await getFirebase();
  const doc = await firestore.get<StoredTicket>(`tickets/${id}`);
  if (!doc) return undefined;
  const messages = (await firestore.list<StoredMessage>(`tickets/${id}/messages`))
    .map((m) => ({ id: m.id, ...m.data }))
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return { ticket: { id: doc.id, ...doc.data } satisfies Ticket, messages };
}

function message(admin: AdminUser, body: string, internal: boolean): StoredMessage {
  return {
    author: 'admin',
    authorName: admin.name.split(' ')[0] || 'Zakath Online',
    body,
    internal,
    createdAt: new Date(),
  };
}

/**
 * Replies to the person and emails them. People with a Hawl account get a link to the thread;
 * website visitors have no account, so the reply itself is in the email.
 */
export async function replyToTicket(
  admin: AdminUser,
  ticket: Ticket,
  body: string,
  status: TicketStatus,
) {
  const { env, firestore } = await getFirebase();
  await firestore.commit([
    firestore.create(`tickets/${ticket.id}/messages/${crypto.randomUUID()}`, {
      ...message(admin, body, false),
    }),
    firestore.update(`tickets/${ticket.id}`, { status, updatedAt: new Date() }),
    adminAuditWrite(firestore, admin, 'ticket.replied', `ticket:${ticket.id}`),
  ]);
  const send = createEmailSender(env);
  const subject = `Re: ${ticket.subject}`;
  await send(
    ticket.uid
      ? linkEmail(
          ticket.email,
          subject,
          'The Zakath Online team has replied to your request.',
          'Read the reply',
          `${env.HAWL_URL}/help/${ticket.id}`,
        )
      : replyEmail(ticket.email, subject, body),
  );
}

export async function addInternalNote(admin: AdminUser, ticket: Ticket, body: string) {
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.create(`tickets/${ticket.id}/messages/${crypto.randomUUID()}`, {
      ...message(admin, body, true),
    }),
    firestore.update(`tickets/${ticket.id}`, { updatedAt: new Date() }),
    adminAuditWrite(firestore, admin, 'ticket.noted', `ticket:${ticket.id}`),
  ]);
}

export async function setTicketStatus(admin: AdminUser, ticket: Ticket, status: TicketStatus) {
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.update(`tickets/${ticket.id}`, { status, updatedAt: new Date() }),
    adminAuditWrite(firestore, admin, `ticket.status.${status}`, `ticket:${ticket.id}`),
  ]);
}

function replyEmail(to: string, subject: string, body: string) {
  const escape = (v: string) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const outro =
    'To follow up, send a new message from zakath.online/contact and mention this subject.';
  return {
    to,
    subject,
    text: `Assalamu alaykum,\n\n${body}\n\n${outro}\n\nZakath Online`,
    html: `<p>Assalamu alaykum,</p><p style="white-space:pre-wrap">${escape(body)}</p><p>${escape(outro)}</p><p>Zakath Online</p>`,
  };
}
