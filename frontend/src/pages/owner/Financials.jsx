import { useState } from 'react';
import { Box, Button, Grid, IconButton, List, ListItem, ListItemText, Tooltip, Typography, Divider } from '@mui/material';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupeeOutlined';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend } from 'recharts';
import { PageHeader, StatCard, Loading, ErrorState, SectionCard, DemoChip } from '../../components/Common';
import ChartCard from '../../components/ChartCard';
import DataTable from '../../components/DataTable';
import DateRange from '../../components/DateRange';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { money, date, label, monthStart, today, EXPENSE_CATEGORIES } from '../../utils/format';

function Row({ k, v, bold, color }) {
  return <Box sx={{ display: 'flex', justifyContent: 'space-between', py: .75 }}><Typography variant="body2" fontWeight={bold ? 700 : 400}>{k}</Typography><Typography variant="body2" fontWeight={bold ? 700 : 500} color={color}>{v}</Typography></Box>;
}

export default function Financials() {
  const [range, setRange] = useState({ from: monthStart(), to: today() });
  const { data: d, loading, error, reload } = useApi('/api/financials/profit-loss', range);
  const exp = useApi('/api/expenses', range, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const refresh = () => { reload(); exp.reload(); };
  const del = async (e) => {
    if (!(await confirm({ title: 'Delete expense?', message: `${label(e.category)} ${money(e.amount)} on ${date(e.expenseDate)}`, confirmLabel: 'Delete', color: 'error' }))) return;
    try { await api.delete(`/api/expenses/${e.id}`); success('Expense deleted'); refresh(); } catch (er) { showErr(errorMessage(er)); }
  };
  const neg = (v) => (Number(v) < 0 ? 'error.main' : 'success.main');
  return (
    <>
      <PageHeader title="Profit & Loss" subtitle="Operational estimate from actual batch costs, supplies, returns, wastage and expenses – not a tax or accounting statement" icon={<CurrencyRupeeIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({})}>Add expense</Button>} />
      <DateRange {...range} onChange={setRange} />
      {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <Grid container spacing={2}>
          <Grid item xs={6} md={3}><StatCard label="Net revenue" value={money(d.netRevenue)} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Gross profit" value={money(d.grossProfit)} hint={`${d.grossMarginPercent}% margin`} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Net profit after losses" value={money(d.netProfitAfterLosses)} color={neg(d.netProfitAfterLosses)} /></Grid>
          <Grid item xs={6} md={3}><StatCard label="Inventory value" value={money(d.inventoryValueSellable)} hint={`${money(d.inventoryValueTotal)} incl. expired/blocked`} /></Grid>
          <Grid item xs={12} md={5}>
            <SectionCard title="Statement" subtitle={`${date(d.from)} – ${date(d.to)}`}>
              <Row k="Total purchases" v={money(d.totalPurchases)} />
              <Row k="Supplier return credit" v={money(d.supplierReturnCredit)} />
              <Divider sx={{ my: 1 }} />
              <Row k="Supply value" v={money(d.supplyValue)} />
              <Row k="Less customer returns" v={`– ${money(d.customerReturns)}`} />
              <Row k="Net revenue" v={money(d.netRevenue)} bold />
              <Row k="Less COGS" v={`– ${money(d.cogs)}`} />
              <Row k="Gross profit" v={money(d.grossProfit)} bold color={neg(d.grossProfit)} />
              <Row k="Less expenses" v={`– ${money(d.expenses)}`} />
              <Row k="Net profit" v={money(d.netProfit)} bold color={neg(d.netProfit)} />
              <Row k="Less wastage loss" v={`– ${money(d.wastageLoss)}`} />
              <Row k="Less discarded returns" v={`– ${money(d.returnDiscardLoss)}`} />
              <Divider sx={{ my: 1 }} />
              <Row k="Estimated net profit after losses" v={money(d.netProfitAfterLosses)} bold color={neg(d.netProfitAfterLosses)} />
            </SectionCard>
          </Grid>
          <Grid item xs={12} md={7}>
            <ChartCard title="Monthly trend" empty={!d.monthly.some((m) => Number(m.revenue) || Number(m.expenses) || Number(m.wastage))} height={300}>
              <BarChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" /><XAxis dataKey="period" fontSize={12} /><YAxis fontSize={11} /><RTooltip formatter={(v) => money(v)} /><Legend />
                <Bar dataKey="revenue" name="Revenue" fill="#0d2149" /><Bar dataKey="cogs" name="COGS" fill="#90a4ae" /><Bar dataKey="grossProfit" name="Gross profit" fill="#0f8b8d" /><Bar dataKey="expenses" name="Expenses" fill="#ed8b00" /><Bar dataKey="wastage" name="Wastage" fill="#d32f2f" />
              </BarChart>
            </ChartCard>
          </Grid>
          <Grid item xs={12} md={5}>
            <SectionCard title="How these figures are calculated">
              <List dense disablePadding>{d.formulae.map((f) => <ListItem key={f} disableGutters><ListItemText primary={f} primaryTypographyProps={{ variant: 'body2' }} /></ListItem>)}</List>
            </SectionCard>
          </Grid>
          <Grid item xs={12} md={7}>
            <SectionCard title="Expenses" subtitle={d.expensesByCategory.map((e) => `${label(e.name)} ${money(e.value)}`).join(' · ') || 'No expenses in this period'} noPad>
              <DataTable noCard rows={exp.data} loading={exp.loading} error={exp.error} searchKeys={['category', 'description']} defaultSort={{ key: 'expenseDate', dir: 'desc' }}
                columns={[
                  { key: 'expenseDate', label: 'Date', render: (e) => date(e.expenseDate) },
                  { key: 'category', label: 'Category', mobile: 'title', render: (e) => <Typography variant="body2" fontWeight={600}>{label(e.category)}<DemoChip show={e.demo} /></Typography> },
                  { key: 'amount', label: 'Amount', align: 'right', render: (e) => money(e.amount) },
                  { key: 'description', label: 'Description', wide: true },
                ]}
                actions={(e) => <>
                  <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ row: e })}><EditIcon fontSize="small" /></IconButton></Tooltip>
                  <Tooltip title="Delete"><IconButton size="small" onClick={() => del(e)}><DeleteIcon fontSize="small" color="error" /></IconButton></Tooltip>
                </>}
                empty={{ title: 'No expenses recorded', message: 'Record electricity, transport, salary and other costs for net profit.' }} />
            </SectionCard>
          </Grid>
        </Grid>
      )}
      <FormDialog open={!!dlg} title={dlg?.row ? 'Edit expense' : 'Add expense'} maxWidth="xs" onClose={() => setDlg(null)} initial={dlg?.row || { expenseDate: today() }}
        fields={[
          { name: 'category', label: 'Category', type: 'select', required: true, options: EXPENSE_CATEGORIES.map((v) => ({ value: v, label: label(v) })) },
          { name: 'amount', label: 'Amount (₹)', type: 'number', required: true, min: 0.01 },
          { name: 'expenseDate', label: 'Date', type: 'date', required: true, maxDate: today() },
          { name: 'description', label: 'Description', type: 'textarea' },
        ]}
        onSubmit={async (v) => { if (dlg.row) await api.put(`/api/expenses/${dlg.row.id}`, v); else await api.post('/api/expenses', v); success('Expense saved'); setDlg(null); refresh(); }} />
      {dialog}
    </>
  );
}
