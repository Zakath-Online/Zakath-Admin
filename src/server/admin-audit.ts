import 'server-only';
import type { Firestore, Write } from '@/firebase/firestore';
import type { AdminUser } from '@/server/session';

export interface AdminAuditEntry {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  /** What the action was about, e.g. `ticket:<id>` or `user:<uid>`. Never personal data. */
  target: string;
  createdAt: Date;
}

/** Every admin action is recorded (ADR 0011). Entries are create-only. */
export function adminAuditWrite(
  firestore: Firestore,
  admin: AdminUser,
  action: string,
  target: string,
): Write {
  return firestore.create(`adminAudit/${crypto.randomUUID()}`, {
    adminId: admin.id,
    adminEmail: admin.email,
    action,
    target,
    createdAt: new Date(),
  });
}
