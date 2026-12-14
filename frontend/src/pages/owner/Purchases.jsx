import { useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, IconButton,
  TextField, Tooltip, Typography, useMediaQuery, Table, TableHead, TableRow, TableCell, TableBody,
} from '@mui/material';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLongOutlined';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import UndoIcon from '@mui/icons-material/UndoOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import { PageHeader, StatusChip, DemoChip, KeyValue } from '../../components/Common';
import DataTable from '../../components/DataTable';
import SelectField from '../../components/SelectField';
import DateRange from '../../components/DateRange';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { money, date, today, daysAgo } from '../../utils/format';

function NewPurchase({ open, onClose, onSaved }) {
  const lk = useLookups('products', 'suppliers', 'locations');
  const full = useMediaQuery((t) => t.breakpoints.down('sm'));
  const line = () => ({ key: Math.random(), productId: '', batchNumber: '', quantity: '', unitCost: '', manufacturingDate: '', expiryDate: '', locationId: '' });
  const [head, setHead] = useState({ supplierId: '', invoiceNumber: '', purchaseDate: today(), remarks: '' });
  const [items, setItems] = useState([line()]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const upd = (k, patch) => setItems(items.map((i) => (i.key === k ? { ...i, ...patch } : i)));
  const total = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0);
  const close = () => { setItems([line()]); setHead({ supplierId: '', invoiceNumber: '', purchaseDate: today(), remarks: '' }); setErr(null); onClose(); };

  const save = async () => {
    setErr(null);
    if (!head.supplierId) return setErr('Select the supplier.');
    const valid = items.filter((i) => i.productId);
    if (!valid.length) return setErr('Add at least one item.');
    for (const i of valid) {
      if (!i.batchNumber.trim() || !i.quantity || Number(i.quantity) < 1 || !i.expiryDate) return setErr('Each item needs a batch number, quantity (at least 1) and expiry date.');
      if (i.expiryDate <= head.purchaseDate) return setErr(`Expiry date for batch ${i.batchNumber} must be after the purchase date.`);
    }
    setBusy(true);
    try {
      await api.post('/api/purchases', {
        ...head, invoiceNumber: head.invoiceNumber || null, remarks: head.remarks || null,
        items: valid.map((i) => ({ productId: i.productId, batchNumber: i.batchNumber.trim(), quantity: Number(i.quantity), unitCost: i.unitCost === '' ? null : Number(i.unitCost),
          manufacturingDate: i.manufacturingDate || null, expiryDate: i.expiryDate, locationId: i.locationId || null })),
      });
      onSaved(); close();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : close} maxWidth="lg" fullWidth fullScreen={full}>
      <DialogTitle sx={{ fontWeight: 700 }}>Record purchase</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Each item creates a batch and adds its quantity to stock.</Typography>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} md={5}><SelectField label="Supplier" required value={head.supplierId} onChange={(x) => setHead({ ...head, supplierId: x })} options={lk.supplierOpts} /></Grid>
          <Grid item xs={6} md={3}><TextField size="small" label="Invoice number" value={head.invoiceNumber} onChange={(e) => setHead({ ...head, invoiceNumber: e.target.value })} /></Grid>
          <Grid item xs={6} md={4}><TextField size="small" type="date" label="Purchase date *" InputLabelProps={{ shrink: true }} value={head.purchaseDate} inputProps={{ max: today() }} onChange={(e) => setHead({ ...head, purchaseDate: e.target.value })} /></Grid>
        </Grid>
        {items.map((i, idx) => (
          <Card variant="outlined" key={i.key} sx={{ mb: 1.5 }}><CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
            <Grid container spacing={1.5} alignItems="center">
              <Grid item xs={12} md={4}><SelectField label={`Product ${idx + 1}`} required value={i.productId} options={lk.productOpts}
                onChange={(x) => { const p = lk.products.find((pp) => pp.id === x); upd(i.key, { productId: x, unitCost: p?.purchasePrice ?? '' }); }} /></Grid>
              <Grid item xs={6} md={2}><TextField size="small" label="Batch no. *" value={i.batchNumber} onChange={(e) => upd(i.key, { batchNumber: e.target.value })} /></Grid>
              <Grid item xs={6} md={2}><TextField size="small" type="number" label="Quantity *" value={i.quantity} inputProps={{ min: 1, step: 1 }} onChange={(e) => upd(i.key, { quantity: e.target.value })} /></Grid>
              <Grid item xs={6} md={2}><TextField size="small" type="number" label="Unit cost (₹)" value={i.unitCost} inputProps={{ min: 0 }} onChange={(e) => upd(i.key, { unitCost: e.target.value })} /></Grid>
              <Grid item xs={6} md={2}><Typography variant="body2" fontWeight={600}>{money((Number(i.quantity) || 0) * (Number(i.unitCost) || 0))}</Typography></Grid>
              <Grid item xs={6} md={3}><TextField size="small" type="date" label="Mfg date" InputLabelProps={{ shrink: true }} value={i.manufacturingDate} onChange={(e) => upd(i.key, { manufacturingDate: e.target.value })} /></Grid>
              <Grid item xs={6} md={3}><TextField size="small" type="date" label="Expiry date *" InputLabelProps={{ shrink: true }} value={i.expiryDate} onChange={(e) => upd(i.key, { expiryDate: e.target.value })} /></Grid>
              <Grid item xs={10} md={5}><SelectField label="Storage location" value={i.locationId} onChange={(x) => upd(i.key, { locationId: x })} options={lk.locationOpts} /></Grid>
              <Grid item xs={2} md={1} sx={{ textAlign: 'right' }}><IconButton onClick={() => setItems(items.length > 1 ? items.filter((x) => x.key !== i.key) : [line()])}><DeleteIcon color="error" /></IconButton></Grid>
            </Grid>
          </CardContent></Card>
        ))}
        <Button startIcon={<AddIcon />} onClick={() => setItems([...items, line()])}>Add item</Button>
        <TextField size="small" label="Remarks" value={head.remarks} onChange={(e) => setHead({ ...head, remarks: e.target.value })} sx={{ mt: 2 }} />
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5, justifyContent: 'space-between' }}>
        <Typography variant="subtitle1" fontWeight={700}>Total {money(total)}</Typography>
        <Box><Button onClick={close} color="inherit" disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}>Save purchase</Button></Box>
      </DialogActions>
    </Dialog>
  );
}

function PurchaseView({ p, onClose }) {
  return (
    <Dialog open={!!p} onClose={onClose} maxWidth="md" fullWidth>
      {p && <>
        <DialogTitle sx={{ fontWeight: 700 }}>Purchase #{p.id} <StatusChip value={p.status} /></DialogTitle>
        <DialogContent dividers>
          <KeyValue items={[['Supplier', p.supplier?.name], ['Invoice', p.invoiceNumber], ['Date', date(p.purchaseDate)], ['Total', money(p.totalAmount)], ['Recorded by', p.createdBy?.fullName], ['Remarks', p.remarks]]} />
          <Divider sx={{ my: 2 }} />
          <Box sx={{ overflowX: 'auto' }}><Table size="small"><TableHead><TableRow><TableCell>Product</TableCell><TableCell>Batch</TableCell><TableCell>Expiry</TableCell><TableCell align="right">Qty</TableCell><TableCell align="right">Unit cost</TableCell><TableCell align="right">Total</TableCell></TableRow></TableHead>
            <TableBody>{p.items.map((i) => <TableRow key={i.id}><TableCell>{i.product?.name}</TableCell><TableCell>{i.batch?.batchNumber}</TableCell><TableCell>{date(i.batch?.expiryDate)}</TableCell><TableCell align="right">{i.quantity}</TableCell><TableCell align="right">{money(i.unitCost)}</TableCell><TableCell align="right">{money(i.lineTotal)}</TableCell></TableRow>)}</TableBody></Table></Box>
        </DialogContent>
        <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
      </>}
    </Dialog>
  );
}

export default function Purchases() {
  const [range, setRange] = useState({ from: daysAgo(90), to: today() });
  const { data, loading, error, reload } = useApi('/api/purchases', range, { initial: [] });
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(null);
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const cancel = async (p) => {
    const r = await confirm({ title: `Cancel purchase #${p.id}?`, message: 'Allowed only while its batches are untouched. The received stock is removed and the record is kept as cancelled.', confirmLabel: 'Cancel purchase', color: 'error', withInput: true });
    if (!r) return;
    try { await api.post(`/api/purchases/${p.id}/cancel`, { reason: r.value }); success('Purchase cancelled'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  return (
    <>
      <PageHeader title="Purchases" subtitle="Supplier invoices, purchase items and the batches they created" icon={<ReceiptLongIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Record purchase</Button>} />
      <DateRange {...range} onChange={setRange} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} onRowClick={setView} defaultSort={{ key: 'purchaseDate', dir: 'desc' }}
        searchKeys={['id', 'invoiceNumber', (p) => p.supplier?.name, (p) => p.items?.map((i) => `${i.product?.name} ${i.batch?.batchNumber}`).join(' ')]}
        filters={[{ key: 'status', label: 'Status', options: [{ value: 'COMPLETED', label: 'Completed' }, { value: 'CANCELLED', label: 'Cancelled' }] }]}
        columns={[
          { key: 'id', label: 'Purchase', mobile: 'title', render: (p) => <Box><Typography variant="body2" fontWeight={600}>#{p.id} · {p.supplier?.name}<DemoChip show={p.demo} /></Typography><Typography variant="caption" color="text.secondary">Invoice {p.invoiceNumber || '—'}</Typography></Box> },
          { key: 'purchaseDate', label: 'Date', render: (p) => date(p.purchaseDate) },
          { key: 'items', label: 'Items', sortable: false, wide: true, render: (p) => <Typography variant="body2">{p.items.map((i) => `${i.product?.name} × ${i.quantity}`).join(', ')}</Typography> },
          { key: 'totalAmount', label: 'Total', align: 'right', render: (p) => money(p.totalAmount) },
          { key: 'status', label: 'Status', render: (p) => <StatusChip value={p.status} /> },
        ]}
        actions={(p) => <>
          <Tooltip title="View"><IconButton size="small" onClick={() => setView(p)}><VisibilityIcon fontSize="small" /></IconButton></Tooltip>
          {p.status === 'COMPLETED' && <Tooltip title="Cancel purchase"><IconButton size="small" onClick={() => cancel(p)}><UndoIcon fontSize="small" color="error" /></IconButton></Tooltip>}
        </>}
        empty={{ title: 'No purchases in this period', message: 'Record a supplier invoice to register its batches.', action: <Button variant="contained" onClick={() => setOpen(true)}>Record purchase</Button> }} />
      <NewPurchase open={open} onClose={() => setOpen(false)} onSaved={() => { success('Purchase recorded and batches created'); reload(); }} />
      <PurchaseView p={view} onClose={() => setView(null)} />
      {dialog}
    </>
  );
}
