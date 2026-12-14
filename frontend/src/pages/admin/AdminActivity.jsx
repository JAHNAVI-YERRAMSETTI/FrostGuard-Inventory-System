import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import { Typography } from '@mui/material';
import { PageHeader, StatusChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import useApi from '../../hooks/useApi';
import { dateTime, label } from '../../utils/format';

export default function AdminActivity({ apiUrl = '/api/admin/activity', title = 'Activity & Access Log', subtitle = 'Every important action and every Admin access to business data' }) {
  const { data, loading, error, reload } = useApi(apiUrl, null, { initial: [] });
  const roles = [...new Set((data || []).map((r) => r.role).filter(Boolean))];
  const modules = [...new Set((data || []).map((r) => r.module).filter(Boolean))];
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} icon={<HistoryIcon />} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['username', 'action', 'module', 'details']} defaultSort={{ key: 'createdAt', dir: 'desc' }}
        filters={[{ key: 'role', label: 'Role', options: roles.map((v) => ({ value: v, label: v })) }, { key: 'module', label: 'Module', options: modules.map((v) => ({ value: v, label: v })) }]}
        columns={[
          { key: 'createdAt', label: 'When', render: (r) => dateTime(r.createdAt) },
          { key: 'username', label: 'User', mobile: 'title', render: (r) => <Typography variant="body2" fontWeight={600}>{r.username} <StatusChip value={r.role} variant="outlined" /></Typography> },
          { key: 'action', label: 'Action', render: (r) => label(r.action) },
          { key: 'module', label: 'Module' },
          { key: 'details', label: 'Details', wide: true, render: (r) => <Typography variant="body2" sx={{ maxWidth: 480 }}>{r.details}</Typography> },
          { key: 'ipAddress', label: 'IP', mobile: 'hide' },
        ]} empty={{ title: 'No activity recorded yet' }} />
    </>
  );
}
