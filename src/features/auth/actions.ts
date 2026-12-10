'use server';

import { redirect } from 'next/navigation';
import { safeNextPath } from '@/lib/safe-redirect';
import { getFirebase } from '@/server/firebase';
import { endAdminSession, startAdminSession } from '@/server/session';
import { identityMessage, type AuthState } from './validation';

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get('email') ?? '')
    .trim()
    .toLowerCase();
  const password = String(form.get('password') ?? '');
  const next = safeNextPath(String(form.get('next') ?? ''), '/');
  if (!email || !password) return { status: 'error', message: 'Enter your email and password.' };
  const { identity } = await getFirebase();
  try {
    const { idToken, localId } = await identity.signInWithPassword(email, password);
    if (!(await startAdminSession(localId, idToken))) {
      return { status: 'error', message: 'This account does not have access to Diwan.' };
    }
  } catch (e) {
    return { status: 'error', message: identityMessage(e) };
  }
  redirect(next);
}

export async function signOut() {
  await endAdminSession();
  redirect('/sign-in');
}
