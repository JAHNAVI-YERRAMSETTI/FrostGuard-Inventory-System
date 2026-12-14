import { Button, Grid } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeartOutlined';
import { PageHeader, SectionCard, StatusChip, KeyValue, Loading, ErrorState, StatCard } from '../../components/Common';
import useApi from '../../hooks/useApi';
import { number, dateTime } from '../../utils/format';

export default function AdminHealth() {
  const { data: h, loading, error, reload } = useApi('/api/admin/health');
  return (
    <>
      <PageHeader title="Application Health" subtitle="Live application, database and record statistics" icon={<MonitorHeartIcon />}
        actions={<Button startIcon={<RefreshIcon />} variant="outlined" onClick={reload}>Refresh</Button>} />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <Grid container spacing={2.5}>
          <Grid item xs={6} md={3}><StatCard label="Application" value={<StatusChip value={h.application.status} />} hint={`Uptime ${h.application.uptime}`} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Database" value={<StatusChip value={h.database.status} />} hint={`${h.database.responseMs ?? '-'} ms`} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Errors (24h)" value={h.errorsLast24h} hint={`${h.warningsLast24h} warnings`} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Open tickets" value={h.openTickets} /></Grid>
          <Grid item xs={12} md={6}>
            <SectionCard title="Database">
              <KeyValue items={[['Status', <StatusChip value={h.database.status} />], ['Server', h.database.product], ['Schema', h.database.catalog], ['JDBC URL', h.database.url], h.database.error && ['Error', h.database.error]]} />
            </SectionCard>
          </Grid>
          <Grid item xs={12} md={6}>
            <SectionCard title="Application runtime">
              <KeyValue items={[['Name', h.application.name], ['Port', h.application.port], ['Java', h.application.javaVersion], ['Started', dateTime(h.application.startedAt)],
                ['Memory used', `${h.application.memoryUsedMb} MB of ${h.application.memoryMaxMb} MB`], ['CPU cores', h.application.processors], ['Upload folder', h.application.uploadDir], ['Free disk', `${number(h.application.diskFreeMb)} MB`]]} />
            </SectionCard>
          </Grid>
          <Grid item xs={12}>
            <SectionCard title="Records" subtitle={`Checked ${dateTime(h.checkedAt)}`}>
              <KeyValue items={Object.entries(h.records).map(([k, v]) => [k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), number(v)])} />
            </SectionCard>
          </Grid>
        </Grid>
      )}
    </>
  );
}
