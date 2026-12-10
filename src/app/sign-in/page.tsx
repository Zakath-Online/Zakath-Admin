import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/common/AuthCard';
import { FormMessage } from '@/features/auth/FormMessage';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { SignInForm } from '@/features/auth/SignInForm';
import { safeNextPath } from '@/lib/safe-redirect';
import { isGoogleEnabled } from '@/server/firebase';
import { getAdmin } from '@/server/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const params = await searchParams;
  const next = safeNextPath(params.next, '/');
  if (await getAdmin()) redirect(next);
  return (
    <AuthCard title="Diwan" intro="Zakath Online administration. Admins only.">
      {params.error === 'not-admin' && (
        <FormMessage tone="error">This account does not have access to Diwan.</FormMessage>
      )}
      {params.error === 'google' && (
        <FormMessage tone="error">Google sign-in did not complete. Please try again.</FormMessage>
      )}
      {(await isGoogleEnabled()) && (
        <>
          <GoogleButton next={next} />
          <p className="text-center text-sm text-muted">or with your email</p>
        </>
      )}
      <SignInForm next={next} />
    </AuthCard>
  );
}
