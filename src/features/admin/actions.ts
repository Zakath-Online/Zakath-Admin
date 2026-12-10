'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { parseBody, type TicketStatus } from '@/features/support/tickets';
import { requireAdmin } from '@/server/session';
import { addInternalNote, getTicket, replyToTicket, setTicketStatus } from '@/server/tickets';
import { deleteUser, getUser, resendVerification, setUserDisabled } from '@/server/users';
import { removeEntry, setContacted } from '@/server/waitlist';

export interface ActionState {
  error?: string;
  done?: string;
}

const STATUSES: TicketStatus[] = ['new', 'open', 'waiting', 'resolved'];
const statusOf = (form: FormData, fallback: TicketStatus): TicketStatus => {
  const value = String(form.get('status') ?? '');
  return (STATUSES as string[]).includes(value) ? (value as TicketStatus) : fallback;
};

async function ticketFrom(form: FormData) {
  const found = await getTicket(String(form.get('ticketId') ?? ''));
  if (!found) redirect('/');
  return found.ticket;
}

export async function replyAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const ticket = await ticketFrom(form);
  const body = parseBody(form);
  if (!body.ok) return { error: body.error };
  await replyToTicket(admin, ticket, body.value, statusOf(form, 'waiting'));
  revalidatePath(`/tickets/${ticket.id}`);
  return { done: 'Reply sent.' };
}

export async function noteAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const ticket = await ticketFrom(form);
  const body = parseBody(form);
  if (!body.ok) return { error: body.error };
  await addInternalNote(admin, ticket, body.value);
  revalidatePath(`/tickets/${ticket.id}`);
  return { done: 'Note added.' };
}

export async function statusAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const ticket = await ticketFrom(form);
  await setTicketStatus(admin, ticket, statusOf(form, ticket.status));
  revalidatePath(`/tickets/${ticket.id}`);
}

async function userFrom(form: FormData) {
  const user = await getUser(String(form.get('uid') ?? ''));
  if (!user) redirect('/users');
  return user;
}

export async function disableAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const user = await userFrom(form);
  await setUserDisabled(admin, user.account.uid, form.get('disabled') === 'true');
  revalidatePath(`/users/${user.account.uid}`);
}

export async function verificationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const user = await userFrom(form);
  if (user.account.emailVerified) return { error: 'This email is already verified.' };
  await resendVerification(admin, user);
  return { done: 'Verification email sent.' };
}

export async function deleteUserAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const user = await userFrom(form);
  if (
    String(form.get('confirm') ?? '')
      .trim()
      .toLowerCase() !== user.account.email
  ) {
    return { error: "Type the account's email address to confirm." };
  }
  if (user.account.uid === admin.id) return { error: 'You cannot delete your own account here.' };
  await deleteUser(admin, user.account.uid);
  redirect('/users?deleted=1');
}

export async function contactedAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setContacted(admin, String(form.get('id') ?? ''), form.get('contacted') === 'true');
  revalidatePath('/waitlist');
}

export async function removeWaitlistAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  await removeEntry(admin, String(form.get('id') ?? ''));
  revalidatePath('/waitlist');
}
