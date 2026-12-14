import { useState } from 'react';
import { Box, Drawer, FormControlLabel, IconButton, Switch, Tooltip, Typography, Divider, Stack } from '@mui/material';
import LayersIcon from '@mui/icons-material/LayersOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import PlaceIcon from '@mui/icons-material/PlaceOutlined';
import HistoryIcon from '@mui/icons-material/HistoryOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { PageHeader, StatusChip, DemoChip, KeyValue, Loading } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import api from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, qty, date, dateTime, daysText, label } from '../../utils/format';

export function BatchHistory({ batch, onClose }) {
  const { data, loading } = useApi(batch ? `/api/inventory/batches/${batch.id}/history` : null, null, { initial: [] });
  return (
    <Drawer anchor="right" open={!!batch} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 480 } } }}>
      {batch && <Box sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">{batch.productName} · {batch.batchNumber}</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton>
        </Box>
        <KeyValue items={[['Supplier', batch.supplierName], ['Location', batch.locationName || 'Unassigned'], ['Received', `${date(batch.receivedDate)} · ${qty(batch.receivedQuantity, batch.unit)}`],
          ['Available', qty(batch.availableQuantity, batch.unit)], ['Manufactured', date(batch.manufacturingDate)], ['Expiry', `${date(batch.expiryDate)} (${daysText(batch.daysToExpiry)})`],
          ['Risk', <><StatusChip value={batch.risk} /> <Typography variant="caption" component="span">{batch.riskReason}</Typography></>], ['Invoice', batch.invoiceReference]]} />
        <Divider sx={{ my: 2 }} />
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Movement history</Typography>
        {loading ? <Loading minHeight={100} /> : <Stack divider={<Divider />}>{data.map((m) => (
          <Box key={m.id} sx={{ py: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="body2" fontWeight={600}>{label(m.movementType)}</Typography>
              <Typography variant="body2" color={m.changeQuantity < 0 ? 'error.main' : 'success.main'} fontWeight={600}>{m.changeQuantity > 0 ? '+' : ''}{m.changeQuantity}</Typography></Box>
            <Typography variant="caption" color="text.secondary">{m.previousQuantity} → {m.resultingQuantity} · {m.user?.fullName || '—'} · {dateTime(m.createdAt)}{m.reason ? ` · ${m.reason}` : ''}</Typography>
          </Box>))}</Stack>}
      </Box>}
    </Drawer>
  );
}

export default function Batches() {
  const { isOwner } = useAuth();
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const { data, loading, error, reload } = useApi('/api/inventory/batches', { includeEmpty }, { initial: [] });
  const lk = useLookups(...(isOwner ? ['suppliers', 'locations'] : []));
  const [dlg, setDlg] = useState(null);
  const [hist, setHist] = useState(null);
  const { success } = useNotify();
  const products = [...new Set((data || []).map((b) => b.productName))];
  const locs = [...new Set((data || []).map((b) => b.locationName || 'Unassigned'))];

  return (
    <>
      <PageHeader title="Batches" subtitle="Each received batch is tracked separately with its own expiry, quantity and freezer" icon={<LayersIcon />}
        actions={<FormControlLabel control={<Switch checked={includeEmpty} onChange={(e) => setIncludeEmpty(e.target.checked)} />} label="Show depleted batches" />} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['productName', 'productCode', 'batchNumber', 'supplierName', 'locationName']} searchPlaceholder="Search product or batch number…"
        defaultSort={{ key: 'expiryDate', dir: 'asc' }} onRowClick={setHist}
        filters={[
          { key: 'productName', label: 'Product', options: products.map((p) => ({ value: p, label: p })) },
          { key: 'location', label: 'Location', options: locs.map((p) => ({ value: p, label: p })), test: (r, v) => (r.locationName || 'Unassigned') === v },
          { key: 'risk', label: 'Risk', options: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((v) => ({ value: v, label: label(v) })) },
          { key: 'status', label: 'Status', options: ['ACTIVE', 'BLOCKED', 'QUARANTINE', 'DEPLETED'].map((v) => ({ value: v, label: label(v) })) },
        ]}
        columns={[
          { key: 'batchNumber', label: 'Batch', mobile: 'title', render: (b) => <Box><Typography variant="body2" fontWeight={600}>{b.productName} · {b.batchNumber}<DemoChip show={b.demo} /></Typography><Typography variant="caption" color="text.secondary">{b.productCode}{b.supplierName ? ` · ${b.supplierName}` : ''}</Typography></Box> },
          { key: 'availableQuantity', label: 'Available', align: 'right', render: (b) => <b>{qty(b.availableQuantity, b.unit)}</b> },
          { key: 'receivedQuantity', label: 'Received', align: 'right', mobile: 'hide' },
          { key: 'receivedDate', label: 'Received on', render: (b) => date(b.receivedDate), mobile: 'hide' },
          { key: 'expiryDate', label: 'Expiry', render: (b) => <Box>{date(b.expiryDate)}<Typography variant="caption" display="block" color={b.daysToExpiry < 0 ? 'error.main' : 'text.secondary'}>{daysText(b.daysToExpiry)}</Typography></Box> },
          { key: 'locationName', label: 'Location', render: (b) => b.locationName || <Typography variant="body2" color="warning.main">Unassigned</Typography> },
          ...(isOwner ? [{ key: 'unitCost', label: 'Unit cost', align: 'right', render: (b) => money(b.unitCost), mobile: 'hide' }] : []),
          { key: 'risk', label: 'Risk', render: (b) => <Tooltip title={b.riskReason || ''}><span><StatusChip value={b.risk} /></span></Tooltip> },
          { key: 'status', label: 'Status', render: (b) => <StatusChip value={b.status} /> },
        ]}
        actions={(b) => <>
          <Tooltip title="History"><IconButton size="small" onClick={() => setHist(b)}><HistoryIcon fontSize="small" /></IconButton></Tooltip>
          {isOwner && <Tooltip title="Assign location"><IconButton size="small" onClick={() => setDlg({ mode: 'loc', b })}><PlaceIcon fontSize="small" /></IconButton></Tooltip>}
          {isOwner && <Tooltip title="Edit batch"><IconButton size="small" onClick={() => setDlg({ mode: 'edit', b })}><EditIcon fontSize="small" /></IconButton></Tooltip>}
        </>}
        empty={{ title: 'No batches have been added yet', message: 'Select a product and register its first stock batch from Stock Operations → Stock In, or record a purchase.' }} />
      <BatchHistory batch={hist} onClose={() => setHist(null)} />
      <FormDialog open={dlg?.mode === 'loc'} title={`Assign location – ${dlg?.b?.batchNumber || ''}`} maxWidth="xs" onClose={() => setDlg(null)}
        subtitle="Moves the whole batch. To move part of a batch, use Storage → Transfer."
        initial={{ locationId: dlg?.b?.locationId ?? '' }} fields={[{ name: 'locationId', label: 'Storage location', type: 'select', required: true, options: lk.locationOpts }]}
        onSubmit={async (v) => { await api.put(`/api/inventory/batches/${dlg.b.id}/location`, v); success('Location assigned'); setDlg(null); reload(); }} />
      <FormDialog open={dlg?.mode === 'edit'} title={`Edit batch – ${dlg?.b?.productName || ''}`} onClose={() => setDlg(null)}
        subtitle="Quantities can only change through stock movements (adjustment, wastage, audit)."
        initial={dlg?.b ? { ...dlg.b, supplierId: dlg.b.supplierId ?? '' } : {}}
        fields={[
          { name: 'batchNumber', label: 'Batch number', required: true, sm: 6 },
          { name: 'status', label: 'Status', type: 'select', required: true, sm: 6, options: ['ACTIVE', 'BLOCKED', 'QUARANTINE'].map((v) => ({ value: v, label: label(v) })), helper: 'Blocked / quarantine stock cannot be supplied' },
          { name: 'manufacturingDate', label: 'Manufacturing date', type: 'date', sm: 6 },
          { name: 'expiryDate', label: 'Expiry date', type: 'date', required: true, sm: 6 },
          { name: 'unitCost', label: 'Unit cost (₹)', type: 'number', required: true, min: 0, sm: 6 },
          { name: 'supplierId', label: 'Supplier', type: 'select', sm: 6, options: lk.supplierOpts },
          { name: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
        validate={(v) => (v.manufacturingDate && v.expiryDate && v.manufacturingDate > v.expiryDate ? { expiryDate: 'Expiry must be after manufacturing date' } : {})}
        onSubmit={async (v) => { await api.put(`/api/inventory/batches/${dlg.b.id}`, v); success('Batch updated'); setDlg(null); reload(); }} />
    </>
  );
}
