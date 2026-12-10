import 'server-only';
import type { FirebaseAccount } from '@/firebase/identity';
import { adminAuditWrite } from '@/server/admin-audit';
import { createEmailSender, linkEmail } from '@/server/email';
import { getFirebase } from '@/server/firebase';
import { isUid } from '@/server/ids';
import type { AdminUser } from '@/server/session';

// Account administration (ADR 0011). Nothing here can read financial records: they are
// encrypted with keys Diwan has no means to unwrap.

export interface UserSummary {
  account: FirebaseAccount;
  hasProfile: boolean;
  twoFactorEnabled: boolean;
}

export async function findUserByEmail(email: string): Promise<UserSummary | undefined> {
  const { identity } = await getFirebase();
  const account = await identity.findAccountByEmail(email.trim().toLowerCase());
  return account ? summarise(account) : undefined;
}

export async function getUser(uid: string): Promise<UserSummary | undefined> {
  if (!isUid(uid)) return undefined;
  const { identity } = await getFirebase();
  const account = await identity.getAccount(uid);
  return account ? summarise(account) : undefined;
}

async function summarise(account: FirebaseAccount): Promise<UserSummary> {
  const { firestore } = await getFirebase();
  const [profile, twoFactor] = await Promise.all([
    firestore.get<{ country?: string }>(`users/${account.uid}`),
    firestore.get<{ enabled?: boolean }>(`twoFactor/${account.uid}`),
  ]);
  return {
    account,
    hasProfile: Boolean(profile?.data.country),
    twoFactorEnabled: twoFactor?.data.enabled === true,
  };
}

/** Disabling also ends the person's current sessions. */
export async function setUserDisabled(admin: AdminUser, uid: string, disabled: boolean) {
  const { firestore, identity } = await getFirebase();
  await identity.setDisabled(uid, disabled);
  if (disabled) await identity.revokeSessions(uid);
  await firestore.commit([
    adminAuditWrite(firestore, admin, disabled ? 'user.disabled' : 'user.enabled', `user:${uid}`),
  ]);
}

export async function resendVerification(admin: AdminUser, user: UserSummary) {
  const { env, firestore, identity } = await getFirebase();
  const link = await identity.verificationLink(user.account.email);
  await createEmailSender(env)(
    linkEmail(
      user.account.email,
      'Confirm your email for Zakath Online',
      'Please confirm your email address to finish setting up your Zakath Online account.',
      'Confirm email',
      link,
    ),
  );
  await firestore.commit([
    adminAuditWrite(firestore, admin, 'user.verification-sent', `user:${user.account.uid}`),
  ]);
}

/**
 * Deletes an account on the person's request, exactly as Hawl does: the wrapped data key is
 * removed first, then every record, ticket and reminder claim, then the sign-in account.
 */
export async function deleteUser(admin: AdminUser, uid: string) {
  const { firestore, identity } = await getFirebase();
  await firestore.commit([firestore.remove(`keys/${uid}`)]);
  await firestore.removeTree(`users/${uid}`);
  const reminders = await firestore.query('', 'remindersSent', { where: [['uid', '==', uid]] });
  const tickets = await firestore.query('', 'tickets', { where: [['uid', '==', uid]] });
  for (const ticket of tickets) await firestore.removeTree(ticket.path);
  await firestore.commit([
    firestore.remove(`twoFactor/${uid}`),
    ...reminders.map((r) => firestore.remove(r.path)),
    adminAuditWrite(firestore, admin, 'user.deleted', `user:${uid}`),
  ]);
  await identity.deleteAccount(uid);
}
