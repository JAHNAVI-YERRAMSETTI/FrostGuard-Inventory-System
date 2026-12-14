import { Alert, Box, Grid, Typography } from '@mui/material';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import { PageHeader, StatusChip, StatCard, Loading, ErrorState } from '../../components/Common';
import DataTable from '../../components/DataTable';
import TabsBar, { useTab } from '../../components/TabsBar';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { money, qty, date, daysText } from '../../utils/format';

export default function Expiry() {
  const { isOwner } = useAuth();
  const { data, loading, error, reload } = useApi('/api/expiry');
  const [tab, setTab] = useTab('upcoming');
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const rows = { upcoming: data.upcoming, today: data.today, expired: data.expired, risk: data.risk }[tab] || data.upcoming;
  const r = data.rules;
  return (
    <>
      <PageHeader title="Expiry Monitoring" subtitle={`Upcoming = expiring within ${data.soonDays} days. Expired stock is blocked from supply automatically.`} icon={<EventBusyIcon />} />
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} md={3}><StatCard label="Expiring soon" value={data.upcoming.length} hint={`≤ ${data.soonDays} days`} onClick={() => setTab('upcoming')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Expiring today" value={data.today.length} color="warning.main" onClick={() => setTab('today')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Expired" value={data.expired.length} hint={`${data.expired.reduce((s, b) => s + b.availableQuantity, 0)} units`} onClick={() => setTab('expired')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="High / critical risk" value={data.risk.filter((b) => ['HIGH', 'CRITICAL'].includes(b.risk)).length} onClick={() => setTab('risk')} /></Grid>
      </Grid>
      <Alert severity="info" sx={{ mb: 2 }}>
        Risk rules: <b>Critical</b> = already expired · <b>High</b> = {r.highDays} days or fewer · <b>Medium</b> = {r.mediumDays} days or fewer (raised to High when quantity ≥ {r.quantityEscalation} or stock value ≥ ₹{r.exposureEscalation}) · <b>Low</b> = more shelf life. Alerts at {r.alertDays} days before expiry.
      </Alert>
      <TabsBar value={tab} onChange={setTab} tabs={[{ value: 'upcoming', label: `Upcoming (${data.upcoming.length})` }, { value: 'today', label: `Today (${data.today.length})` }, { value: 'expired', label: `Expired (${data.expired.length})` }, { value: 'risk', label: 'Risk score' }]} />
      <DataTable rows={rows} searchKeys={['productName', 'batchNumber', 'locationName']} defaultSort={tab === 'risk' ? undefined : { key: 'daysToExpiry', dir: 'asc' }}
        filters={[{ key: 'risk', label: 'Risk', options: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((v) => ({ value: v, label: v })) }]}
        columns={[
          { key: 'productName', label: 'Product · batch', mobile: 'title', render: (b) => <Box><Typography variant="body2" fontWeight={600}>{b.productName} · {b.batchNumber}</Typography><Typography variant="caption" color="text.secondary">{b.category}</Typography></Box> },
          { key: 'availableQuantity', label: 'Quantity', align: 'right', render: (b) => <b>{qty(b.availableQuantity, b.unit)}</b> },
          { key: 'expiryDate', label: 'Expiry', render: (b) => date(b.expiryDate) },
          { key: 'daysToExpiry', label: 'Days left', render: (b) => <Typography variant="body2" color={b.daysToExpiry <= 7 ? 'error.main' : 'text.primary'} fontWeight={600}>{daysText(b.daysToExpiry)}</Typography> },
          { key: 'locationName', label: 'Location', render: (b) => b.locationName || 'Unassigned' },
          ...(isOwner ? [{ key: 'stockValue', label: 'Exposure', align: 'right', render: (b) => money(b.stockValue) }] : []),
          { key: 'riskScore', label: 'Risk', render: (b) => <StatusChip value={b.risk} /> },
          { key: 'riskReason', label: 'Reason', wide: true, sortable: false },
        ]}
        empty={{ title: tab === 'expired' ? 'No expired stock' : 'Nothing to show', message: 'Batches appear here as their expiry dates approach.' }} />
    </>
  );
}
