import 'server-only';
import { adminAuditWrite } from '@/server/admin-audit';
import { getFirebase } from '@/server/firebase';
import { isWaitlistId } from '@/server/ids';
import type { AdminUser } from '@/server/session';

export interface WaitlistEntry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: Date;
  contactedAt?: Date | null;
}

/** Newest first. */
export async function listWaitlist(): Promise<WaitlistEntry[]> {
  const { firestore } = await getFirebase();
  const docs = await firestore.list<Omit<WaitlistEntry, 'id'>>('waitlist');
  return docs
    .map((d) => ({ id: d.id, ...d.data }))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function setContacted(admin: AdminUser, id: string, contacted: boolean) {
  if (!isWaitlistId(id)) return;
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.update(`waitlist/${id}`, { contactedAt: contacted ? new Date() : null }),
    adminAuditWrite(
      firestore,
      admin,
      contacted ? 'waitlist.contacted' : 'waitlist.uncontacted',
      `waitlist:${id}`,
    ),
  ]);
}

/** Removes an entry, for example when the person asks to be taken off the list. */
export async function removeEntry(admin: AdminUser, id: string) {
  if (!isWaitlistId(id)) return;
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.remove(`waitlist/${id}`),
    adminAuditWrite(firestore, admin, 'waitlist.removed', `waitlist:${id}`),
  ]);
}

export async function listAudit(limit = 200) {
  const { firestore } = await getFirebase();
  const docs = await firestore.query<{
    adminEmail: string;
    action: string;
    target: string;
    createdAt: Date;
  }>('', 'adminAudit', { orderBy: [['createdAt', 'desc']], limit });
  return docs.map((d) => ({ id: d.id, ...d.data }));
}
