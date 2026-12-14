import NotificationList from '../../components/NotificationList';
export default function Notifications() {
  return <NotificationList base="/api/notifications" title="Notifications" refreshParam />;
}
