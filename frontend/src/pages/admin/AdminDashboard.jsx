import { useNavigate } from 'react-router-dom';
import { Grid, Typography, Box, List, ListItem, ListItemText } from '@mui/material';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import StorageIcon from '@mui/icons-material/StorageOutlined';
import BugReportIcon from '@mui/icons-material/BugReportOutlined';
import SupportAgentIcon from '@mui/icons-material/SupportAgentOutlined';
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import { PageHeader, StatCard, SectionCard, StatusChip, Loading, ErrorState, KeyValue } from '../../components/Common';
import useApi from '../../hooks/useApi';
import { dateTime, label } from '../../utils/format';

export default function AdminDashboard() {
  const { data: d, loading, error, reload } = useApi('/api/admin/dashboard');
  const nav = useNavigate();
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const r = d.usersByRole;
  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle="Technical overview of the FrostGuard application" icon={<DashboardIcon />} />
      <Grid container spacing={2}>
        <Grid item xs={6} md={3}><StatCard label="User accounts" value={d.totalUsers} hint={`${d.activeUsers} active · ${r.OWNER} owner · ${r.STAFF} staff`} icon={<GroupIcon />} onClick={() => nav('/admin/users')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Database" value={<StatusChip value={d.database.status} />} hint={`${d.database.responseMs ?? '-'} ms response`} icon={<StorageIcon />} color="secondary.main" onClick={() => nav('/admin/health')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Errors (24h)" value={d.errorsLast24h} hint={`${d.warningsLast24h} warnings`} icon={<BugReportIcon />} color={d.errorsLast24h ? 'error.main' : 'success.main'} onClick={() => nav('/admin/logs')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Open tickets" value={d.openTickets} icon={<SupportAgentIcon />} color="warning.main" onClick={() => nav('/admin/support')} /></Grid>
        <Grid item xs={12} md={5}>
          <SectionCard title="Application">
            <KeyValue items={[['Status', <StatusChip value={d.application.status} />], ['Uptime', d.application.uptime], ['Java', d.application.javaVersion], ['Port', d.application.port],
              ['Memory', `${d.application.memoryUsedMb} / ${d.application.memoryMaxMb} MB`], ['Database', d.database.product]]} />
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={7}>
          <SectionCard title="Recent system logs" action={<Typography variant="body2" color="secondary" sx={{ cursor: 'pointer' }} onClick={() => nav('/admin/logs')}>View all</Typography>}>
            <List dense disablePadding>
              {d.recentLogs.map((l) => (
                <ListItem key={l.id} disableGutters secondaryAction={<StatusChip value={l.level} />}>
                  <ListItemText primary={l.message} secondary={`${l.source} · ${dateTime(l.createdAt)}`} primaryTypographyProps={{ noWrap: true, fontSize: 14, pr: 8 }} />
                </ListItem>
              ))}
            </List>
          </SectionCard>
        </Grid>
        <Grid item xs={12}>
          <SectionCard title="Recent activity (all users)">
            <List dense disablePadding>
              {d.recentActivity.map((a) => (
                <ListItem key={a.id} disableGutters>
                  <ListItemText primary={<Box component="span"><b>{a.username}</b> · {label(a.action)} <Typography component="span" variant="caption" color="text.secondary">({a.module})</Typography></Box>}
                    secondary={`${a.details || ''} · ${dateTime(a.createdAt)}`} primaryTypographyProps={{ fontSize: 14 }} secondaryTypographyProps={{ noWrap: true }} />
                </ListItem>
              ))}
            </List>
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}
