'use client';

import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { deleteUserAction, verificationAction, type ActionState } from './actions';

function Result({ state }: { state: ActionState }) {
  if (state.error) return <FormMessage tone="error">{state.error}</FormMessage>;
  if (state.done) return <FormMessage tone="info">{state.done}</FormMessage>;
  return null;
}

export function ResendVerification({ uid }: { uid: string }) {
  const [state, action, pending] = useActionState(verificationAction, {} as ActionState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="uid" value={uid} />
      <Result state={state} />
      <Button type="submit" variant="secondary" disabled={pending}>
        Resend verification email
      </Button>
    </form>
  );
}

export function DeleteUser({ uid, email }: { uid: string; email: string }) {
  const [state, action, pending] = useActionState(deleteUserAction, {} as ActionState);
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="uid" value={uid} />
      <p className="text-sm text-muted">
        Only on the person&apos;s request. Deletes their account, every record, Zakat year, payment
        and support ticket. Their data key is destroyed first. This cannot be undone.
      </p>
      <Result state={state} />
      <TextField
        id="confirm-delete"
        name="confirm"
        label={`Type ${email} to confirm`}
        autoComplete="off"
        required
      />
      <Button type="submit" className="bg-danger hover:bg-danger/90" disabled={pending}>
        {pending ? 'Deleting…' : 'Delete account'}
      </Button>
    </form>
  );
}
