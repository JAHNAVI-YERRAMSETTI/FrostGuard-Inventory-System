import { useNavigate } from 'react-router-dom';
import { Box, Button, Card, CardActionArea, Grid, List, ListItem, ListItemText, Typography } from '@mui/material';
import MoveToInboxIcon from '@mui/icons-material/MoveToInboxOutlined';
import OutboxIcon from '@mui/icons-material/OutboxOutlined';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturnOutlined';
import AcUnitIcon from '@mui/icons-material/AcUnitOutlined';
import SearchIcon from '@mui/icons-material/Search';
import WarehouseIcon from '@mui/icons-material/WarehouseOutlined';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import { PageHeader, StatCard, SectionCard, StatusChip, Loading, ErrorState } from '../../components/Common';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { qty, daysText, dateTime, label, number } from '../../utils/format';

export default function StaffDashboard() {
  const { user, can } = useAuth();
  const { data: d, loading, error, reload } = useApi('/api/dashboard/staff');
  const nav = useNavigate();
  const quick = [
    ['STOCK_OUT', 'Supply to customer', 'FEFO picks the right batches', <OutboxIcon />, '/app/stock?tab=out', 'secondary.main'],
    ['STOCK_IN', 'Receive stock', 'Register a new batch', <MoveToInboxIcon />, '/app/stock?tab=in', 'success.main'],
    ['WASTAGE_REPORT', 'Report wastage', 'Damaged / expired stock', <DeleteSweepIcon />, '/app/wastage?new=1', 'error.main'],
    ['RETURN_RECORD', 'Customer return', 'Record returned goods', <AssignmentReturnIcon />, '/app/returns?new=1', 'warning.main'],
    ['TEMPERATURE_RECORD', 'Record temperature', 'Freezer reading', <AcUnitIcon />, '/app/storage?tab=temperature&new=1', 'info.main'],
    ['STOCK_VIEW', 'Search stock', 'Find a product quickly', <SearchIcon />, '/app/inventory', 'primary.main'],
  ].filter(([p]) => can(p));

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const c = d.cards;
  return (
    <>
      <PageHeader title={`Hello, ${user.fullName.split(' ')[0]}`} subtitle="Your daily work at a glance" icon={<DashboardIcon />} />
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Quick actions</Typography>
      <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
        {quick.map(([p, t, s, icon, path, color]) => (
          <Grid item xs={6} sm={4} md={2} key={p}>
            <Card sx={{ height: '100%' }}>
              <CardActionArea onClick={() => nav(path)} sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start' }}>
                <Box sx={{ color, mb: 1 }}>{icon}</Box>
                <Typography fontWeight={700} variant="body2">{t}</Typography>
                <Typography variant="caption" color="text.secondary">{s}</Typography>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={{ xs: 1.5, md: 2 }}>
        <Grid item xs={6} md={3}><StatCard label="Sellable stock" value={number(c.sellableStock)} hint={`${c.activeProducts} products`} icon={<WarehouseIcon />} onClick={can('STOCK_VIEW') ? () => nav('/app/inventory') : undefined} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Low stock" value={c.lowStockProducts} icon={<TrendingDownIcon />} color="warning.main" onClick={can('STOCK_VIEW') ? () => nav('/app/inventory?status=LOW') : undefined} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Expiring soon" value={c.expiringSoonBatches} hint={`${c.expiredBatches} expired`} icon={<EventBusyIcon />} color="error.main" onClick={can('EXPIRY_VIEW') ? () => nav('/app/expiry') : undefined} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="My work today" value={`${c.mySuppliedToday} out`} hint={`${c.myReceivedToday} received`} icon={<OutboxIcon />} color="secondary.main" onClick={() => nav('/app/my-activity')} /></Grid>
        <Grid item xs={12} md={6}>
          <SectionCard title="Expiry alerts" subtitle="Supply these first or report wastage" action={can('EXPIRY_VIEW') && <Button size="small" onClick={() => nav('/app/expiry')}>View all</Button>}>
            {d.expiring.length ? <List dense disablePadding>{d.expiring.map((b) => (
              <ListItem key={b.id} disableGutters secondaryAction={<StatusChip value={b.risk} />}>
                <ListItemText primary={`${b.productName} · ${b.batchNumber}`} secondary={`${daysText(b.daysToExpiry)} · ${qty(b.availableQuantity, b.unit)} · ${b.locationName || 'Unassigned'}`} sx={{ pr: 9 }} />
              </ListItem>))}</List> : <Typography variant="body2" color="text.secondary">No batches expiring soon.</Typography>}
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <SectionCard title="Low stock products">
            {d.lowStock.length ? <List dense disablePadding>{d.lowStock.map((s) => (
              <ListItem key={s.productId} disableGutters secondaryAction={<StatusChip value={s.status} />}>
                <ListItemText primary={s.name} secondary={`Available ${s.sellableQuantity} ${s.unit} · minimum ${s.minStock}`} sx={{ pr: 12 }} />
              </ListItem>))}</List> : <Typography variant="body2" color="text.secondary">All products are above minimum stock.</Typography>}
          </SectionCard>
        </Grid>
        <Grid item xs={12}>
          <SectionCard title="My recent stock activity" action={<Button size="small" onClick={() => nav('/app/my-activity')}>My activity</Button>}>
            {d.recentActivity.length ? <List dense disablePadding>{d.recentActivity.map((m) => (
              <ListItem key={m.id} disableGutters><ListItemText primary={`${label(m.type)} · ${m.product} (${m.batch})`} secondary={`${m.change > 0 ? '+' : ''}${m.change} · ${dateTime(m.at)}`} /></ListItem>
            ))}</List> : <Typography variant="body2" color="text.secondary">You have not recorded any stock movements yet.</Typography>}
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}
