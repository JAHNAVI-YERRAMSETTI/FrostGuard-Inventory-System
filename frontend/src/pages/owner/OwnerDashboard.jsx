import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid, List, ListItemButton, ListItemText, Typography, Alert, Chip } from '@mui/material';
import Inventory2Icon from '@mui/icons-material/Inventory2Outlined';
import WarehouseIcon from '@mui/icons-material/WarehouseOutlined';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import ErrorIcon from '@mui/icons-material/ErrorOutline';
import MoveToInboxIcon from '@mui/icons-material/MoveToInboxOutlined';
import OutboxIcon from '@mui/icons-material/OutboxOutlined';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupeeOutlined';
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area } from 'recharts';
import { PageHeader, StatCard, SectionCard, StatusChip, Loading, ErrorState, EmptyState } from '../../components/Common';
import ChartCard, { CHART_COLORS, RISK_COLORS, STATUS_COLORS } from '../../components/ChartCard';
import useApi from '../../hooks/useApi';
import { money, number, qty, date, dateTime, label, daysText } from '../../utils/format';

function AlertList({ items, empty, render, onClick }) {
  if (!items?.length) return <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>{empty}</Typography>;
  return <List dense disablePadding>{items.map((i, idx) => <ListItemButton key={i.id || i.productId || idx} onClick={() => onClick(i)} sx={{ px: 1, borderRadius: 1.5 }}>{render(i)}</ListItemButton>)}</List>;
}

export default function OwnerDashboard() {
  const { data: d, loading, error, reload } = useApi('/api/dashboard/owner');
  const nav = useNavigate();
  if (loading) return <Loading text="Loading dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const c = d.cards, ch = d.charts, a = d.alerts;

  return (
    <>
      <PageHeader title="Business Dashboard" subtitle={`Live figures from your records · updated ${dateTime(d.generatedAt)}`} icon={<DashboardIcon />}
        actions={<>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={reload}>Refresh</Button>
          <Button variant="contained" color="secondary" startIcon={<OutboxIcon />} onClick={() => nav('/app/stock?tab=out')}>New supply</Button>
        </>} />
      {(c.pendingWastage > 0 || c.pendingReturns > 0) && (
        <Alert severity="warning" sx={{ mb: 2 }} action={<Box sx={{ display: 'flex', gap: 1 }}>
          {c.pendingWastage > 0 && <Button color="inherit" size="small" onClick={() => nav('/app/wastage?status=PENDING')}>Review wastage</Button>}
          {c.pendingReturns > 0 && <Button color="inherit" size="small" onClick={() => nav('/app/returns?status=PENDING')}>Review returns</Button>}
        </Box>}>
          {c.pendingWastage} wastage report(s) and {c.pendingReturns} return(s) are waiting for your approval.
        </Alert>
      )}
      <Grid container spacing={{ xs: 1.5, md: 2 }}>
        <Grid item xs={6} sm={4} lg={2.4}><StatCard label="Active products" value={number(c.activeProducts)} icon={<Inventory2Icon />} onClick={() => nav('/app/products')} /></Grid>
        <Grid item xs={6} sm={4} lg={2.4}><StatCard label="Available stock" value={number(c.totalAvailableStock)} hint="sellable units" icon={<WarehouseIcon />} color="secondary.main" onClick={() => nav('/app/inventory')} /></Grid>
        <Grid item xs={6} sm={4} lg={2.4}><StatCard label="Low-stock products" value={c.lowStockProducts} icon={<TrendingDownIcon />} color="warning.main" onClick={() => nav('/app/inventory?status=LOW')} /></Grid>
        <Grid item xs={6} sm={4} lg={2.4}><StatCard label="Expiring soon" value={c.expiringSoonBatches} hint={`batches ≤ ${c.expiringSoonDays} days`} icon={<EventBusyIcon />} color="warning.main" onClick={() => nav('/app/expiry')} /></Grid>
        <Grid item xs={6} sm={4} lg={2.4}><StatCard label="Expired batches" value={c.expiredBatches} icon={<ErrorIcon />} color="error.main" onClick={() => nav('/app/expiry?tab=expired')} /></Grid>
        <Grid item xs={6} sm={4} lg={3}><StatCard label="Received today" value={number(c.todayReceived)} hint="units" icon={<MoveToInboxIcon />} color="success.main" onClick={() => nav('/app/stock?tab=movements')} /></Grid>
        <Grid item xs={6} sm={4} lg={3}><StatCard label="Supplied today" value={number(c.todaySupplied)} hint={money(c.todaySuppliedValue)} icon={<OutboxIcon />} color="secondary.main" onClick={() => nav('/app/stock?tab=supplies')} /></Grid>
        <Grid item xs={6} sm={6} lg={3}><StatCard label="Wastage today" value={number(c.todayWastage)} hint={money(c.todayWastageLoss) + ' loss'} icon={<DeleteSweepIcon />} color="error.main" onClick={() => nav('/app/wastage')} /></Grid>
        <Grid item xs={6} sm={6} lg={3}><StatCard label="Inventory value" value={money(c.inventoryValue)} hint="sellable stock at batch cost" icon={<CurrencyRupeeIcon />} color="primary.main" onClick={() => nav('/app/financials')} /></Grid>

        <Grid item xs={12} lg={8}>
          <ChartCard title="Stock received vs supplied" subtitle="Last 14 days (units)" empty={!ch.receivedVsSupplied.some((x) => x.received || x.supplied)} height={280}>
            <AreaChart data={ch.receivedVsSupplied} margin={{ left: -10, right: 10 }}>
              <defs>
                <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2e7d32" stopOpacity={0.3} /><stop offset="100%" stopColor="#2e7d32" stopOpacity={0} /></linearGradient>
                <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0f8b8d" stopOpacity={0.3} /><stop offset="100%" stopColor="#0f8b8d" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" />
              <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} fontSize={12} />
              <YAxis fontSize={12} allowDecimals={false} />
              <Tooltip labelFormatter={date} />
              <Legend />
              <Area type="monotone" dataKey="received" name="Received" stroke="#2e7d32" fill="url(#gIn)" strokeWidth={2} />
              <Area type="monotone" dataKey="supplied" name="Supplied" stroke="#0f8b8d" fill="url(#gOut)" strokeWidth={2} />
            </AreaChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <ChartCard title="Expiry risk distribution" subtitle="Batches with stock" empty={!ch.riskDistribution.some((x) => x.batches)} height={280}>
            <PieChart>
              <Pie data={ch.riskDistribution.filter((x) => x.batches)} dataKey="batches" nameKey="name" innerRadius="52%" outerRadius="80%" paddingAngle={2}
                onClick={() => nav('/app/expiry?tab=risk')} cursor="pointer">
                {ch.riskDistribution.filter((x) => x.batches).map((x) => <Cell key={x.name} fill={RISK_COLORS[x.name]} />)}
              </Pie>
              <Tooltip formatter={(v, n, p) => [`${v} batches · ${p.payload.quantity} units`, label(n)]} />
              <Legend formatter={label} />
            </PieChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <ChartCard title="Category-wise stock" subtitle="Sellable units" empty={!ch.categoryStock.length} height={280}>
            <PieChart>
              <Pie data={ch.categoryStock} dataKey="value" nameKey="name" outerRadius="78%">
                {ch.categoryStock.map((x, i) => <Cell key={x.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <ChartCard title="Stock status" subtitle="Products by sellable stock vs minimum" height={280}>
            <BarChart data={ch.stockStatus} margin={{ left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" />
              <XAxis dataKey="name" tickFormatter={label} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip labelFormatter={label} />
              <Bar dataKey="value" name="Products" radius={[6, 6, 0, 0]} onClick={() => nav('/app/inventory')} cursor="pointer">
                {ch.stockStatus.map((x) => <Cell key={x.name} fill={STATUS_COLORS[x.name]} />)}
              </Bar>
            </BarChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} sm={6} lg={4}>
          <ChartCard title="Wastage by product" subtitle="Approved, last 30 days" empty={!ch.wastageByProduct.length && 'No approved wastage in the last 30 days.'} height={280}>
            <BarChart data={ch.wastageByProduct.slice(0, 6)} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" />
              <XAxis type="number" allowDecimals={false} fontSize={12} />
              <YAxis type="category" dataKey="name" width={100} fontSize={11} />
              <Tooltip formatter={(v, n, p) => [`${v} units · ${money(p.payload.loss)}`, 'Wasted']} />
              <Bar dataKey="quantity" fill="#d32f2f" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ChartCard>
          {ch.wastageByCategory.length > 0 && (
            <Box sx={{ display: 'flex', gap: .75, flexWrap: 'wrap', mt: 1 }}>
              {ch.wastageByCategory.map((w) => <Chip key={w.name} size="small" variant="outlined" label={`${w.name}: ${w.quantity} (${money(w.loss)})`} />)}
            </Box>
          )}
        </Grid>

        <Grid item xs={12} md={6} lg={4}>
          <SectionCard title="Low stock" action={<Button size="small" onClick={() => nav('/app/inventory?status=LOW')}>View all</Button>}>
            <AlertList items={a.lowStock} empty="All products are above minimum stock." onClick={() => nav('/app/inventory?status=LOW')}
              render={(i) => <><ListItemText primary={i.name} secondary={`Available ${i.available} ${i.unit} · minimum ${i.minimum}`} /><StatusChip value={i.status} /></>} />
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={6} lg={4}>
          <SectionCard title="Upcoming expiry" action={<Button size="small" onClick={() => nav('/app/expiry')}>View all</Button>}>
            <AlertList items={a.upcomingExpiry} empty="No batches expiring soon." onClick={() => nav('/app/expiry')}
              render={(b) => <><ListItemText primary={`${b.productName} · ${b.batchNumber}`} secondary={`${daysText(b.daysToExpiry)} · ${qty(b.availableQuantity, b.unit)} · ${b.locationName || 'Unassigned'}`} /><StatusChip value={b.risk} /></>} />
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={6} lg={4}>
          <SectionCard title="Expired batches" action={<Button size="small" onClick={() => nav('/app/expiry?tab=expired')}>View all</Button>}>
            <AlertList items={a.expired} empty="No expired stock. Well done!" onClick={() => nav('/app/expiry?tab=expired')}
              render={(b) => <ListItemText primary={`${b.productName} · ${b.batchNumber}`} secondary={`Expired ${date(b.expiryDate)} · ${qty(b.availableQuantity, b.unit)} in ${b.locationName || 'Unassigned'}`} primaryTypographyProps={{ color: 'error.main', fontWeight: 600 }} />} />
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <SectionCard title="Abnormal freezer temperatures" subtitle="Last 7 days" action={<Button size="small" onClick={() => nav('/app/storage?tab=temperature')}>Temperature log</Button>}>
            <AlertList items={a.abnormalTemperatures} empty="All recorded readings are within limits." onClick={() => nav('/app/storage?tab=temperature')}
              render={(t) => <ListItemText primary={`${t.location}: ${t.temperature}°C`} secondary={`Allowed ${t.range}°C · ${dateTime(t.recordedAt)}`} primaryTypographyProps={{ color: 'error.main', fontWeight: 600 }} />} />
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <SectionCard title="Recent incoming stock" action={<Button size="small" onClick={() => nav('/app/batches')}>Batches</Button>}>
            {a.recentIncoming.length ? (
              <AlertList items={a.recentIncoming} onClick={() => nav('/app/batches')}
                render={(m) => <ListItemText primary={`${m.product} · ${m.batch}`} secondary={`+${m.quantity} into ${m.location} · ${dateTime(m.at)}`} />} />
            ) : <EmptyState title="No stock received yet" message="Record a purchase or stock-in to see it here." action={<Button variant="contained" onClick={() => nav('/app/stock?tab=in')}>Record stock-in</Button>} />}
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}
