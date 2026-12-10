import { toCsv } from '@/lib/csv';
import { adminAuditWrite } from '@/server/admin-audit';
import { getFirebase } from '@/server/firebase';
import { requireAdmin } from '@/server/session';
import { listWaitlist } from '@/server/waitlist';

export async function GET() {
  const admin = await requireAdmin();
  const entries = await listWaitlist();
  const { firestore } = await getFirebase();
  await firestore.commit([adminAuditWrite(firestore, admin, 'waitlist.exported', 'waitlist')]);
  const csv = toCsv([
    ['Name', 'Email', 'Phone', 'Joined (UTC)', 'Contacted (UTC)'],
    ...entries.map((e) => [
      e.name,
      e.email,
      e.phone ?? '',
      e.createdAt.toISOString(),
      e.contactedAt ? e.contactedAt.toISOString() : '',
    ]),
  ]);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="waitlist-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
