import { Grid, Typography } from '@mui/material';
import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import { PageHeader, StatusChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import useApi from '../../hooks/useApi';
import { dateTime, label } from '../../utils/format';

export default function MyActivity() {
  const { data, loading, error, reload } = useApi('/api/activity/me');
  return (
    <>
      <PageHeader title="My Activity" subtitle="Everything you have done in FrostGuard" icon={<HistoryIcon />} />
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={6}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>Actions</Typography>
          <DataTable loading={loading} error={error} onRetry={reload} rows={data?.activity || []} defaultSort={{ key: 'createdAt', dir: 'desc' }}
            columns={[
              { key: 'action', label: 'Action', mobile: 'title', render: (r) => <Typography fontWeight={600} variant="body2">{label(r.action)}</Typography> },
              { key: 'module', label: 'Module' },
              { key: 'details', label: 'Details', wide: true },
              { key: 'createdAt', label: 'When', render: (r) => dateTime(r.createdAt) },
            ]} empty={{ title: 'No activity yet' }} />
        </Grid>
        <Grid item xs={12} lg={6}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>My stock movements</Typography>
          <DataTable loading={loading} rows={data?.movements || []} defaultSort={{ key: 'createdAt', dir: 'desc' }}
            searchKeys={[(r) => r.product?.name, (r) => r.batch?.batchNumber, 'movementType']}
            columns={[
              { key: 'product', label: 'Product', mobile: 'title', sort: (r) => r.product?.name, render: (r) => <Typography fontWeight={600} variant="body2">{r.product?.name}</Typography> },
              { key: 'batch', label: 'Batch', sort: (r) => r.batch?.batchNumber, render: (r) => r.batch?.batchNumber },
              { key: 'movementType', label: 'Type', render: (r) => <StatusChip value={r.movementType} /> },
              { key: 'changeQuantity', label: 'Change', align: 'right', render: (r) => (r.changeQuantity > 0 ? '+' : '') + r.changeQuantity },
              { key: 'createdAt', label: 'When', render: (r) => dateTime(r.createdAt) },
            ]} empty={{ title: 'No stock movements recorded by you' }} />
        </Grid>
      </Grid>
    </>
  );
}
