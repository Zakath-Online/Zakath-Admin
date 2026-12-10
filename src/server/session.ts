import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSessionValid, SESSION_DAYS } from '@/firebase/identity';
import { getFirebase } from '@/server/firebase';

// Diwan sessions are Firebase session cookies, like Hawl's, but only for accounts with the
// `admin` claim and a verified email (ADR 0011). The claim is read fresh from Firebase on
// every request, so revoking it takes effect immediately.

export const SESSION_COOKIE = 'diwan_session';
/** Admin sessions are shorter than the Firebase maximum. */
const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const { identity } = await getFirebase();
  const claims = await identity.verifySessionCookie(value);
  if (!claims) return null;
  // Older than the admin session length: treat as signed out even if Firebase allows longer.
  if (Date.now() - claims.authTime.getTime() > ADMIN_SESSION_SECONDS * 1000) return null;
  const account = await identity.getAccount(claims.uid);
  if (!account || !isSessionValid(claims, account)) return null;
  if (!account.emailVerified || account.customClaims.admin !== true) return null;
  return { id: account.uid, email: account.email, name: account.displayName || account.email };
});

/** The signed-in admin, or a redirect to sign-in. Use in every page and action. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect('/sign-in');
  return admin;
}

/**
 * Starts a session from a fresh ID token if the account is an admin. Returns false, without
 * setting anything, for everyone else.
 */
export async function startAdminSession(uid: string, idToken: string): Promise<boolean> {
  const { env, identity } = await getFirebase();
  const account = await identity.getAccount(uid);
  if (!account?.emailVerified || account.customClaims.admin !== true) return false;
  const sessionCookie = await identity.createSessionCookie(idToken);
  (await cookies()).set(SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: env.APP_URL.startsWith('https://'),
    sameSite: 'strict',
    path: '/',
    maxAge: Math.min(ADMIN_SESSION_SECONDS, SESSION_DAYS * 86400),
  });
  return true;
}

export async function endAdminSession() {
  const admin = await getAdmin();
  (await cookies()).delete(SESSION_COOKIE);
  if (admin) {
    const { identity } = await getFirebase();
    await identity.revokeSessions(admin.id).catch(() => undefined);
  }
}
