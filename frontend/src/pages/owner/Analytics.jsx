import { useState } from 'react';
import { Grid, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import InsightsIcon from '@mui/icons-material/InsightsOutlined';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { PageHeader, StatCard, Loading, ErrorState, SectionCard } from '../../components/Common';
import ChartCard, { CHART_COLORS } from '../../components/ChartCard';
import DataTable from '../../components/DataTable';
import DateRange from '../../components/DateRange';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import { money, number, daysAgo, today } from '../../utils/format';

export default function Analytics() {
  const [f, setF] = useState({ from: daysAgo(29), to: today(), groupBy: 'day', categoryId: '', customerId: '' });
  const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
  const { data: d, loading, error, reload } = useApi('/api/analytics/supply', params);
  const lk = useLookups('categories', 'customers');
  return (
    <>
      <PageHeader title="Supply Analytics" subtitle="Descriptive analysis of recorded customer supplies (no forecasting)" icon={<InsightsIcon />} />
      <DateRange from={f.from} to={f.to} onChange={(r) => setF({ ...f, ...r })}>
        <ToggleButtonGroup size="small" exclusive value={f.groupBy} onChange={(_, v) => v && setF({ ...f, groupBy: v })}>
          <ToggleButton value="day">Daily</ToggleButton><ToggleButton value="week">Weekly</ToggleButton><ToggleButton value="month">Monthly</ToggleButton>
        </ToggleButtonGroup>
        <TextField select size="small" label="Category" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })} sx={{ width: 180 }}>
          <MenuItem value="">All</MenuItem>{lk.categoryOpts.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Customer" value={f.customerId} onChange={(e) => setF({ ...f, customerId: e.target.value })} sx={{ width: 200 }}>
          <MenuItem value="">All</MenuItem>{lk.customerOpts.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
      </DateRange>
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <Grid container spacing={2}>
          <Grid item xs={6} md={3}><StatCard label="Units supplied" value={number(d.totalQuantity)} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Supply value" value={money(d.totalValue)} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Supplies" value={number(d.supplyCount)} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Customers served" value={number(d.customerCount)} /></Grid>
          <Grid item xs={12} lg={8}>
            <ChartCard title="Supply trend" subtitle={`Quantity and value per ${f.groupBy}`} empty={!d.trend.some((t) => t.quantity)} height={290}>
              <LineChart data={d.trend} margin={{ left: -5, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" /><XAxis dataKey="period" fontSize={11} /><YAxis yAxisId="q" fontSize={12} allowDecimals={false} /><YAxis yAxisId="v" orientation="right" fontSize={11} />
                <Tooltip formatter={(v, n) => (n === 'Value' ? money(v) : v)} /><Legend />
                <Line yAxisId="q" dataKey="quantity" name="Quantity" stroke="#0f8b8d" strokeWidth={2} dot={false} />
                <Line yAxisId="v" dataKey="value" name="Value" stroke="#0d2149" strokeWidth={2} dot={false} />
              </LineChart>
            </ChartCard>
          </Grid>
          <Grid item xs={12} lg={4}>
            <ChartCard title="Category-wise supply" empty={!d.byCategory.length} height={290}>
              <PieChart><Pie data={d.byCategory} dataKey="quantity" nameKey="name" outerRadius="75%">{d.byCategory.map((x, i) => <Cell key={x.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart>
            </ChartCard>
          </Grid>
          <Grid item xs={12} md={6}>
            <ChartCard title="Most supplied products" empty={!d.byProduct.length} height={300}>
              <BarChart data={d.byProduct.slice(0, 10)} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" /><XAxis type="number" fontSize={12} allowDecimals={false} /><YAxis type="category" dataKey="name" width={110} fontSize={11} />
                <Tooltip formatter={(v, n, p) => [`${v} ${p.payload.unit || ''} · ${money(p.payload.value)}`, 'Supplied']} /><Bar dataKey="quantity" fill="#0f8b8d" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ChartCard>
          </Grid>
          <Grid item xs={12} md={6}>
            <SectionCard title="Customer-wise supply" noPad>
              <DataTable noCard rows={d.byCustomer} rowKey="name" searchKeys={['name']} defaultSort={{ key: 'value', dir: 'desc' }} pageSize={10}
                columns={[{ key: 'name', label: 'Customer', mobile: 'title' }, { key: 'quantity', label: 'Units', align: 'right' }, { key: 'value', label: 'Value', align: 'right', render: (r) => money(r.value) }]}
                empty={{ title: 'No supplies in this period' }} />
            </SectionCard>
          </Grid>
          <Grid item xs={12}>
            <SectionCard title="Product-wise supply" noPad>
              <DataTable noCard rows={d.byProduct} rowKey="name" searchKeys={['name']} defaultSort={{ key: 'quantity', dir: 'desc' }}
                columns={[{ key: 'name', label: 'Product', mobile: 'title' }, { key: 'quantity', label: 'Quantity', align: 'right', render: (r) => `${r.quantity} ${r.unit || ''}` }, { key: 'value', label: 'Value', align: 'right', render: (r) => money(r.value) }]}
                empty={{ title: 'No supplies in this period' }} />
            </SectionCard>
          </Grid>
        </Grid>
      )}
    </>
  );
}
