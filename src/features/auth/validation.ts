import { IdentityError } from '@/firebase/identity';

export type AuthState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string };

/** Plain-language messages for Firebase Authentication errors. */
export function identityMessage(error: unknown): string {
  const code = error instanceof IdentityError ? error.code : '';
  switch (code) {
    case 'INVALID_LOGIN_CREDENTIALS':
    case 'INVALID_PASSWORD':
    case 'EMAIL_NOT_FOUND':
      return 'That email and password do not match an account.';
    case 'TOO_MANY_ATTEMPTS_TRY_LATER':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'USER_DISABLED':
      return 'This account has been disabled.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
