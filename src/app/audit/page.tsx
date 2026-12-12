import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';
import { listAudit } from '@/server/admin-audit';
import { requireAdmin } from '@/server/session';

export const metadata: Metadata = { title: 'Audit' };

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'UTC',
});

export default async function AuditPage() {
  await requireAdmin();
  const entries = await listAudit();
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Audit</h1>
      <p className="text-muted">The last 200 admin actions. Entries cannot be edited or removed.</p>
      <Card className="relative overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand text-muted">
            <tr>
              <th className="p-3 font-medium">When (UTC)</th>
              <th className="p-3 font-medium">Admin</th>
              <th className="p-3 font-medium">Action</th>
              <th className="p-3 font-medium">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="p-3 whitespace-nowrap">{timeFormat.format(e.createdAt)}</td>
                <td className="p-3">{e.adminEmail}</td>
                <td className="p-3 font-mono">{e.action}</td>
                <td className="p-3 font-mono text-xs">{e.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length === 0 && <p className="p-6 text-muted">No admin actions yet.</p>}
      </Card>
    </div>
  );
}
