import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormMessage } from '@/features/auth/FormMessage';
import { requireAdmin } from '@/server/session';
import { findUserByEmail } from '@/server/users';

export const metadata: Metadata = { title: 'Users' };

export default async function UsersPage({ searchParams }: PageProps<'/users'>) {
  await requireAdmin();
  const params = await searchParams;
  const email = typeof params.email === 'string' ? params.email.trim() : '';
  if (email) {
    const user = await findUserByEmail(email);
    if (user) redirect(`/users/${user.account.uid}`);
  }
  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Users</h1>
      {params.deleted === '1' && <FormMessage tone="info">The account was deleted.</FormMessage>}
      {email && <FormMessage tone="error">{`No account uses ${email}.`}</FormMessage>}
      <Card>
        <form method="get" className="space-y-4">
          <TextField
            id="email"
            name="email"
            type="email"
            label="Find an account by email"
            defaultValue={email}
            required
          />
          <Button type="submit">Find</Button>
        </form>
      </Card>
    </div>
  );
}
