import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Checkbox, Chip, Divider, FormControlLabel, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography,
  Table, TableBody, TableCell, TableHead, TableRow, CircularProgress,
} from '@mui/material';
import SwapVertIcon from '@mui/icons-material/SwapVertOutlined';
import MoveToInboxIcon from '@mui/icons-material/MoveToInboxOutlined';
import OutboxIcon from '@mui/icons-material/OutboxOutlined';
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined';
import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import TuneIcon from '@mui/icons-material/TuneOutlined';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import UndoIcon from '@mui/icons-material/UndoOutlined';
import { PageHeader, SectionCard, StatusChip, DemoChip, HelpTip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import SelectField from '../../components/SelectField';
import DateRange from '../../components/DateRange';
import TabsBar, { useTab } from '../../components/TabsBar';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage, fieldErrors } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, qty, date, dateTime, daysText, label, today, daysAgo } from '../../utils/format';

/* ---------------- Stock In ---------------- */
function StockIn() {
  const lk = useLookups('products', 'suppliers', 'locations');
  const blank = { productId: '', batchNumber: '', supplierId: '', manufacturingDate: '', receivedDate: today(), expiryDate: '', quantity: '', unitCost: '', locationId: '', invoiceReference: '', remarks: '' };
  const [v, setV] = useState(blank);
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const { success } = useNotify();
  const { isOwner } = useAuth();
  const set = (k, val) => { setV((o) => ({ ...o, [k]: val })); setErrs((e) => ({ ...e, [k]: undefined })); };
  const product = lk.products.find((p) => p.id === v.productId);
  useEffect(() => { if (product && v.unitCost === '') set('unitCost', product.purchasePrice ?? ''); /* eslint-disable-next-line */ }, [v.productId]);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!v.productId) er.productId = 'Select a product';
    if (!v.batchNumber.trim()) er.batchNumber = 'Batch number is required';
    if (!v.quantity || Number(v.quantity) < 1) er.quantity = 'Enter a quantity of at least 1';
    if (!v.receivedDate) er.receivedDate = 'Required';
    if (!v.expiryDate) er.expiryDate = 'Expiry date is required';
    else if (v.expiryDate <= v.receivedDate) er.expiryDate = 'Expiry must be after the received date';
    if (v.manufacturingDate && v.manufacturingDate > v.receivedDate) er.manufacturingDate = 'Cannot be after received date';
    setErrs(er); if (Object.keys(er).length) return;
    setBusy(true); setErr(null);
    try {
      const body = { ...v, quantity: Number(v.quantity), unitCost: v.unitCost === '' ? null : Number(v.unitCost) };
      ['supplierId', 'locationId', 'manufacturingDate'].forEach((k) => { if (body[k] === '') body[k] = null; });
      const { data } = await api.post('/api/stock/in', body);
      success(`Batch ${data.batchNumber} received: ${data.availableQuantity} ${data.unit} of ${data.productName}`);
      setV({ ...blank, receivedDate: v.receivedDate });
    } catch (ex) { setErr(errorMessage(ex)); setErrs(fieldErrors(ex)); } finally { setBusy(false); }
  };
  const tf = (k, lbl, props = {}) => <TextField label={lbl} value={v[k]} onChange={(e) => set(k, e.target.value)} error={!!errs[k]} helperText={errs[k] || props.helper} {...props} />;
  return (
    <SectionCard title="Receive stock (new batch)" subtitle="Registers a batch and increases available stock. For supplier invoices with several items use Purchases.">
      <form onSubmit={submit} noValidate>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}><SelectField label="Product" required value={v.productId} onChange={(x) => set('productId', x)} options={lk.productOpts} error={!!errs.productId} helperText={errs.productId} /></Grid>
          <Grid item xs={12} sm={6} md={3}>{tf('batchNumber', 'Batch number *', { placeholder: 'e.g. B001' })}</Grid>
          <Grid item xs={12} sm={6} md={3}>{tf('quantity', `Quantity *${product ? ` (${product.unit?.abbreviation})` : ''}`, { type: 'number', inputProps: { min: 1, step: 1 } })}</Grid>
          <Grid item xs={12} sm={6} md={4}><SelectField label="Supplier" value={v.supplierId} onChange={(x) => set('supplierId', x)} options={lk.supplierOpts} /></Grid>
          <Grid item xs={12} sm={6} md={4}><SelectField label="Storage location" value={v.locationId} onChange={(x) => set('locationId', x)} options={lk.locationOpts} /></Grid>
          <Grid item xs={12} sm={6} md={4}>{tf('unitCost', 'Purchase price per unit (₹)', { type: 'number', inputProps: { min: 0 }, disabled: !isOwner, helper: !isOwner ? 'Uses the product purchase price' : undefined })}</Grid>
          <Grid item xs={12} sm={4}>{tf('manufacturingDate', 'Manufacturing date', { type: 'date', InputLabelProps: { shrink: true } })}</Grid>
          <Grid item xs={12} sm={4}>{tf('receivedDate', 'Received date *', { type: 'date', InputLabelProps: { shrink: true } })}</Grid>
          <Grid item xs={12} sm={4}>{tf('expiryDate', 'Expiry date *', { type: 'date', InputLabelProps: { shrink: true } })}</Grid>
          <Grid item xs={12} sm={6}>{tf('invoiceReference', 'Invoice reference')}</Grid>
          <Grid item xs={12} sm={6}>{tf('remarks', 'Remarks')}</Grid>
          <Grid item xs={12}><Button type="submit" variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <MoveToInboxIcon />}>Confirm stock-in</Button></Grid>
        </Grid>
      </form>
    </SectionCard>
  );
}

/* ---------------- Stock Out (customer supply with FEFO) ---------------- */
function SupplyLine({ line, idx, lk, onChange, onRemove, canPrice, canManual }) {
  const [fefo, setFefo] = useState(null);
  const [batches, setBatches] = useState([]);
  const product = lk.products.find((p) => p.id === line.productId);
  useEffect(() => {
    if (!line.productId || !line.quantity || Number(line.quantity) < 1) { setFefo(null); return; }
    const t = setTimeout(() => api.get('/api/inventory/fefo', { params: { productId: line.productId, quantity: Number(line.quantity) } }).then((r) => setFefo(r.data)).catch(() => setFefo(null)), 300);
    return () => clearTimeout(t);
  }, [line.productId, line.quantity]);
  useEffect(() => {
    if (line.manual && line.productId) api.get('/api/inventory/sellable-batches', { params: { productId: line.productId } }).then((r) => setBatches(r.data)).catch(() => setBatches([]));
  }, [line.manual, line.productId]);
  const alloc = line.allocations || {};
  const allocTotal = Object.values(alloc).reduce((s, x) => s + (Number(x) || 0), 0);
  return (
    <Card variant="outlined" sx={{ mb: 1.5 }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Grid container spacing={1.5} alignItems="center">
          <Grid item xs={12} md={5}><SelectField label={`Product ${idx + 1}`} required value={line.productId} options={lk.productOpts}
            onChange={(x) => { const p = lk.products.find((pp) => pp.id === x); onChange({ ...line, productId: x, sellingPrice: p?.sellingPrice ?? '', allocations: {} }); }} /></Grid>
          <Grid item xs={6} md={2}><TextField size="small" type="number" label={`Quantity${product ? ` (${product.unit?.abbreviation})` : ''}`} value={line.quantity} inputProps={{ min: 1, step: 1 }} onChange={(e) => onChange({ ...line, quantity: e.target.value })} /></Grid>
          <Grid item xs={6} md={2}><TextField size="small" type="number" label="Selling price (₹)" value={line.sellingPrice} disabled={!canPrice} inputProps={{ min: 0 }} onChange={(e) => onChange({ ...line, sellingPrice: e.target.value })} /></Grid>
          <Grid item xs={8} md={2}><Typography variant="body2" fontWeight={600}>{line.quantity && line.sellingPrice !== '' ? money(Number(line.quantity) * Number(line.sellingPrice)) : '—'}</Typography></Grid>
          <Grid item xs={4} md={1} sx={{ textAlign: 'right' }}><IconButton onClick={onRemove}><DeleteIcon color="error" /></IconButton></Grid>
        </Grid>
        {fefo && !line.manual && (
          <Box sx={{ mt: 1.5 }}>
            <Alert severity={fefo.sufficient ? 'info' : 'error'} sx={{ py: 0 }}>{fefo.message}</Alert>
            {fefo.allocations.length > 0 && <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1 }}>
              {fefo.allocations.map((a) => <Chip key={a.batchId} size="small" color="secondary" variant="outlined" label={`${a.batchNumber}: ${a.allocate} (exp ${date(a.expiryDate)}, ${a.location || 'unassigned'})`} />)}
            </Stack>}
          </Box>
        )}
        {canManual && line.productId && (
          <FormControlLabel sx={{ mt: 1 }} control={<Checkbox size="small" checked={!!line.manual} onChange={(e) => onChange({ ...line, manual: e.target.checked, allocations: {} })} />}
            label={<Typography variant="body2">Pick batches manually (override FEFO)</Typography>} />
        )}
        {line.manual && (
          <Box sx={{ mt: 1 }}>
            {batches.length === 0 ? <Typography variant="body2" color="text.secondary">No sellable batches.</Typography> : (
              <Table size="small"><TableHead><TableRow><TableCell>Batch</TableCell><TableCell>Expiry</TableCell><TableCell align="right">Available</TableCell><TableCell align="right" width={120}>Take</TableCell></TableRow></TableHead>
                <TableBody>{batches.map((b) => (
                  <TableRow key={b.id}><TableCell>{b.batchNumber}</TableCell><TableCell>{date(b.expiryDate)} ({daysText(b.daysToExpiry)})</TableCell><TableCell align="right">{b.availableQuantity}</TableCell>
                    <TableCell align="right"><TextField size="small" type="number" value={alloc[b.id] ?? ''} inputProps={{ min: 0, max: b.availableQuantity }}
                      onChange={(e) => onChange({ ...line, allocations: { ...alloc, [b.id]: e.target.value } })} /></TableCell></TableRow>))}
                </TableBody></Table>
            )}
            <Typography variant="caption" color={allocTotal === Number(line.quantity) ? 'success.main' : 'error.main'}>Allocated {allocTotal} of {line.quantity || 0}</Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function StockOut() {
  const lk = useLookups('products', 'customers');
  const { isOwner, can } = useAuth();
  const newLine = () => ({ key: Math.random(), productId: '', quantity: '', sellingPrice: '', manual: false, allocations: {} });
  const [head, setHead] = useState({ customerId: '', supplyDate: today(), reference: '', remarks: '' });
  const [lines, setLines] = useState([newLine()]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const { success } = useNotify();
  const total = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.sellingPrice) || 0), 0);

  const submit = async () => {
    setErr(null);
    if (!head.customerId) return setErr('Select the customer.');
    const valid = lines.filter((l) => l.productId);
    if (!valid.length) return setErr('Add at least one product.');
    for (const l of valid) {
      if (!l.quantity || Number(l.quantity) < 1) return setErr('Every product needs a quantity of at least 1.');
      if (l.manual) {
        const t = Object.values(l.allocations).reduce((s, x) => s + (Number(x) || 0), 0);
        if (t !== Number(l.quantity)) return setErr('Manual batch quantities must add up to the line quantity.');
      }
    }
    setBusy(true);
    try {
      const body = {
        ...head, reference: head.reference || null, remarks: head.remarks || null,
        items: valid.map((l) => ({
          productId: l.productId, quantity: Number(l.quantity), sellingPrice: l.sellingPrice === '' ? null : Number(l.sellingPrice),
          allocations: l.manual ? Object.entries(l.allocations).filter(([, q]) => Number(q) > 0).map(([batchId, q]) => ({ batchId: Number(batchId), quantity: Number(q) })) : null,
        })),
      };
      const { data } = await api.post('/api/stock/supplies', body);
      setDone(data); success(`Supply #${data.id} recorded – ${money(data.totalAmount)}`);
      setLines([newLine()]); setHead({ customerId: '', supplyDate: head.supplyDate, reference: '', remarks: '' });
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <SectionCard title="Customer supply (stock-out)" subtitle="FEFO recommends the earliest-expiring sellable batches. Expired, blocked and quarantined stock is never supplied.">
      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
      {done && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setDone(null)}>Supply #{done.id} to {done.customer?.businessName}: {done.items.map((i) => `${i.product.name} ${i.quantity} from ${i.batch.batchNumber}`).join(', ')}.</Alert>}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={5}><SelectField label="Customer" required value={head.customerId} onChange={(x) => setHead({ ...head, customerId: x })} options={lk.customerOpts} /></Grid>
        <Grid item xs={6} md={3}><TextField size="small" type="date" label="Supply date *" InputLabelProps={{ shrink: true }} value={head.supplyDate} inputProps={{ max: today() }} onChange={(e) => setHead({ ...head, supplyDate: e.target.value })} /></Grid>
        <Grid item xs={6} md={4}><TextField size="small" label="Reference / bill no." value={head.reference} onChange={(e) => setHead({ ...head, reference: e.target.value })} /></Grid>
      </Grid>
      {lines.map((l, i) => (
        <SupplyLine key={l.key} line={l} idx={i} lk={lk} canPrice={isOwner} canManual={can('MANUAL_BATCH_SELECT')}
          onChange={(nl) => setLines(lines.map((x) => (x.key === l.key ? nl : x)))} onRemove={() => setLines(lines.length > 1 ? lines.filter((x) => x.key !== l.key) : [newLine()])} />
      ))}
      <Button startIcon={<AddIcon />} onClick={() => setLines([...lines, newLine()])}>Add product</Button>
      <TextField size="small" label="Remarks" value={head.remarks} onChange={(e) => setHead({ ...head, remarks: e.target.value })} sx={{ mt: 2 }} />
      <Divider sx={{ my: 2 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h6">Total: {money(total)}</Typography>
        <Button variant="contained" color="secondary" size="large" disabled={busy} onClick={submit} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <OutboxIcon />}>Confirm supply</Button>
      </Box>
    </SectionCard>
  );
}

/* ---------------- Supplies list ---------------- */
function Supplies() {
  const { isOwner } = useAuth();
  const [range, setRange] = useState({ from: daysAgo(30), to: today() });
  const { data, loading, error, reload } = useApi('/api/stock/supplies', range, { initial: [] });
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const cancel = async (s) => {
    const r = await confirm({ title: `Cancel supply #${s.id}?`, message: 'Stock is returned to the original batches and a reversal is recorded. The original record is kept.', confirmLabel: 'Cancel supply', color: 'error', withInput: true });
    if (!r) return;
    try { await api.post(`/api/stock/supplies/${s.id}/cancel`, { reason: r.value }); success('Supply cancelled'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  return (
    <>
      <DateRange {...range} onChange={setRange} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['id', 'reference', (s) => s.customer?.businessName, (s) => s.items?.map((i) => i.product?.name).join(' ')]}
        defaultSort={{ key: 'supplyDate', dir: 'desc' }}
        filters={[{ key: 'status', label: 'Status', options: [{ value: 'COMPLETED', label: 'Completed' }, { value: 'CANCELLED', label: 'Cancelled' }] }]}
        columns={[
          { key: 'id', label: 'Supply', mobile: 'title', render: (s) => <Box><Typography variant="body2" fontWeight={600}>#{s.id} · {s.customer?.businessName}<DemoChip show={s.demo} /></Typography><Typography variant="caption" color="text.secondary">{s.reference || 'No reference'}{s.manualAllocation ? ' · manual batches' : ''}</Typography></Box> },
          { key: 'supplyDate', label: 'Date', render: (s) => date(s.supplyDate) },
          { key: 'items', label: 'Items', wide: true, sortable: false, render: (s) => <Typography variant="body2">{s.items.map((i) => `${i.product.name} × ${i.quantity} (${i.batch.batchNumber})`).join(', ')}</Typography> },
          { key: 'totalAmount', label: 'Value', align: 'right', render: (s) => money(s.totalAmount) },
          { key: 'createdBy', label: 'By', sort: (s) => s.createdBy?.fullName, render: (s) => s.createdBy?.fullName, mobile: 'hide' },
          { key: 'status', label: 'Status', render: (s) => <StatusChip value={s.status} /> },
        ]}
        actions={isOwner ? (s) => s.status === 'COMPLETED' && <Tooltip title="Cancel supply"><IconButton size="small" onClick={() => cancel(s)}><UndoIcon fontSize="small" color="error" /></IconButton></Tooltip> : undefined}
        empty={{ title: 'No supplies in this period', message: 'Customer supplies recorded in the Stock Out tab appear here.' }} />
      {dialog}
    </>
  );
}

/* ---------------- Movements ---------------- */
function Movements() {
  const { isOwner } = useAuth();
  const [range, setRange] = useState({ from: daysAgo(30), to: today() });
  const { data, loading, error, reload } = useApi('/api/inventory/movements', range, { initial: [] });
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const types = [...new Set((data || []).map((m) => m.movementType))];
  const reverse = async (m) => {
    const r = await confirm({ title: 'Reverse this movement?', message: `A correction of ${-m.changeQuantity} will be recorded on batch ${m.batch?.batchNumber}. The original entry stays in the history.`, confirmLabel: 'Record reversal', withInput: true });
    if (!r) return;
    try { await api.post(`/api/inventory/movements/${m.id}/reverse`, { reason: r.value }); success('Reversal recorded'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  return (
    <>
      <DateRange {...range} onChange={setRange} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={[(m) => m.product?.name, (m) => m.batch?.batchNumber, 'reason', (m) => m.user?.fullName]}
        defaultSort={{ key: 'createdAt', dir: 'desc' }} dense
        filters={[{ key: 'movementType', label: 'Type', options: types.map((t) => ({ value: t, label: label(t) })) }]}
        columns={[
          { key: 'createdAt', label: 'Date / time', render: (m) => dateTime(m.createdAt) },
          { key: 'product', label: 'Product · batch', mobile: 'title', sort: (m) => m.product?.name, render: (m) => <Typography variant="body2" fontWeight={600}>{m.product?.name} · {m.batch?.batchNumber}<DemoChip show={m.demo} /></Typography> },
          { key: 'movementType', label: 'Type', render: (m) => <Chip size="small" variant="outlined" label={label(m.movementType)} /> },
          { key: 'previousQuantity', label: 'Before', align: 'right' },
          { key: 'changeQuantity', label: 'Change', align: 'right', render: (m) => <Typography variant="body2" fontWeight={700} color={m.changeQuantity < 0 ? 'error.main' : 'success.main'}>{m.changeQuantity > 0 ? '+' : ''}{m.changeQuantity}</Typography> },
          { key: 'resultingQuantity', label: 'After', align: 'right' },
          { key: 'user', label: 'User', sort: (m) => m.user?.fullName, render: (m) => m.user?.fullName || '—' },
          { key: 'reason', label: 'Reason', wide: true },
        ]}
        actions={isOwner ? (m) => !m.reversalOf && m.movementType !== 'REVERSAL' && ['ADJUSTMENT', 'AUDIT_CORRECTION'].includes(m.movementType) && <Tooltip title="Reverse (correction)"><IconButton size="small" onClick={() => reverse(m)}><UndoIcon fontSize="small" /></IconButton></Tooltip> : undefined}
        empty={{ title: 'No stock movements in this period' }} />
      {dialog}
    </>
  );
}

/* ---------------- Adjustment ---------------- */
function Adjust() {
  const batches = useApi('/api/inventory/batches', { includeEmpty: true }, { initial: [] });
  const [open, setOpen] = useState(false);
  const { success } = useNotify();
  const opts = (batches.data || []).map((b) => ({ value: b.id, label: `${b.productName} · ${b.batchNumber} (avail ${b.availableQuantity})` }));
  return (
    <SectionCard title="Stock adjustment" subtitle="Correct a batch quantity with a recorded reason (e.g. counting error). Use Wastage for damaged stock and Stock Audit for physical counts.">
      <Button variant="contained" startIcon={<TuneIcon />} onClick={() => setOpen(true)}>New adjustment</Button>
      <FormDialog open={open} title="Stock adjustment" onClose={() => setOpen(false)} submitLabel="Record adjustment"
        fields={[
          { name: 'batchId', label: 'Batch', type: 'select', required: true, options: opts },
          { name: 'change', label: 'Quantity change', type: 'number', required: true, step: 1, helper: 'Positive adds stock, negative removes it' },
          { name: 'reason', label: 'Reason', type: 'textarea', required: true },
        ]}
        validate={(v) => (Number(v.change) === 0 ? { change: 'Change cannot be zero' } : {})}
        onSubmit={async (v) => { await api.post('/api/inventory/adjustments', v); success('Adjustment recorded'); setOpen(false); batches.reload(); }} />
    </SectionCard>
  );
}

export default function StockOperations() {
  const { can, isOwner } = useAuth();
  const tabs = [
    can('STOCK_IN') && { value: 'in', label: 'Stock In', icon: <MoveToInboxIcon /> },
    can('STOCK_OUT') && { value: 'out', label: 'Stock Out', icon: <OutboxIcon /> },
    can('STOCK_OUT') && { value: 'supplies', label: isOwner ? 'Supplies' : 'My supplies', icon: <ReceiptIcon /> },
    can('MOVEMENT_VIEW') && { value: 'movements', label: 'Movements', icon: <HistoryIcon /> },
    isOwner && { value: 'adjust', label: 'Adjustment', icon: <TuneIcon /> },
  ].filter(Boolean);
  const [tab, setTab] = useTab(tabs[0]?.value);
  const cur = tabs.some((t) => t.value === tab) ? tab : tabs[0]?.value;
  return (
    <>
      <PageHeader title="Stock Operations" subtitle={<>Stock in, customer supplies and the full movement history<HelpTip title="Every quantity change is stored as a movement with user, time and reason. Corrections are new entries, never edits." /></>} icon={<SwapVertIcon />} />
      <TabsBar value={cur} onChange={setTab} tabs={tabs} />
      {cur === 'in' && <StockIn />}
      {cur === 'out' && <StockOut />}
      {cur === 'supplies' && <Supplies />}
      {cur === 'movements' && <Movements />}
      {cur === 'adjust' && <Adjust />}
    </>
  );
}
