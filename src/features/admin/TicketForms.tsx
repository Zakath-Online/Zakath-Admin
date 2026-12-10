'use client';

import { useActionState } from 'react';
import { SelectField } from '@/components/forms/SelectField';
import { TextAreaField } from '@/components/forms/TextAreaField';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { BODY_MAX, ADMIN_STATUS_LABELS } from '@/features/support/tickets';
import { noteAction, replyAction, type ActionState } from './actions';

function Result({ state }: { state: ActionState }) {
  if (state.error) return <FormMessage tone="error">{state.error}</FormMessage>;
  if (state.done) return <FormMessage tone="info">{state.done}</FormMessage>;
  return null;
}

export function ReplyForm({ ticketId, toEmail }: { ticketId: string; toEmail: string }) {
  const [state, action, pending] = useActionState(replyAction, {} as ActionState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="ticketId" value={ticketId} />
      <Result state={state} />
      <TextAreaField
        id="reply"
        name="body"
        label="Reply to the person"
        description={`Sent to ${toEmail}. Never ask for passwords or account numbers.`}
        maxLength={BODY_MAX}
        required
      />
      <SelectField
        id="reply-status"
        name="status"
        label="Then set the status to"
        defaultValue="waiting"
      >
        {(['waiting', 'open', 'resolved'] as const).map((s) => (
          <option key={s} value={s}>
            {ADMIN_STATUS_LABELS[s]}
          </option>
        ))}
      </SelectField>
      <Button type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send reply'}
      </Button>
    </form>
  );
}

export function NoteForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(noteAction, {} as ActionState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="ticketId" value={ticketId} />
      <Result state={state} />
      <TextAreaField
        id="note"
        name="body"
        label="Internal note"
        description="Visible to admins only."
        rows={3}
        maxLength={BODY_MAX}
        required
      />
      <Button type="submit" variant="secondary" disabled={pending}>
        Add note
      </Button>
    </form>
  );
}
