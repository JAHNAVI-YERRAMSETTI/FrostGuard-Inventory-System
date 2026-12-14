import NotificationList from '../../components/NotificationList';

export default function AdminNotifications() {
  return <NotificationList base="/api/admin/notifications" title="Technical notifications" />;
}
