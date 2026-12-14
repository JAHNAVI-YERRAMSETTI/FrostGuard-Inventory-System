import AdminActivity from '../admin/AdminActivity';
export default function ActivityLog() {
  return <AdminActivity apiUrl="/api/activity" title="Activity Log" subtitle="Who did what and when – staff and owner actions" />;
}
