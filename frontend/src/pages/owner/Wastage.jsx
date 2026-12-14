import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Button, IconButton, Tooltip, Typography, Grid } from '@mui/material';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/HighlightOff';
import { PageHeader, StatusChip, DemoChip, StatCard } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, date, label, today, WASTAGE_REASONS } from '../../utils/format';

export default function Wastage() {
  const { isOwner } = useAuth();
  const [sp] = useSearchParams();
  const { data, loading, error, reload } = useApi('/api/wastage', null, { initial: [] });
  const batches = useApi('/api/inventory/batches', null, { initial: [] });
  const [open, setOpen] = useState(sp.get('new') === '1');
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  useEffect(() => { if (sp.get('new') === '1') setOpen(true); }, [sp]);
  const batchOpts = (batches.data || []).filter((b) => b.availableQuantity > 0).map((b) => ({ value: b.id, label: `${b.productName} · ${b.batchNumber} (${b.availableQuantity} ${b.unit}, exp ${date(b.expiryDate)})` }));
  const decide = async (w, approve) => {
    const r = await confirm({ title: approve ? 'Approve wastage?' : 'Reject wastage?', message: approve ? `${w.quantity} × ${w.product?.name} will be deducted from batch ${w.batch?.batchNumber} and recorded as a loss of ${money(w.estimatedLoss)}.` : 'No stock will be deducted.', confirmLabel: approve ? 'Approve' : 'Reject', color: approve ? 'primary' : 'error', withInput: true, inputLabel: 'Note (optional)', inputRequired: false });
    if (!r) return;
    try { await api.post(`/api/wastage/${w.id}/${approve ? 'approve' : 'reject'}`, { note: r.value || null }); success(approve ? 'Wastage approved – stock and loss updated' : 'Wastage rejected'); reload(); batches.reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  const approved = (data || []).filter((w) => w.status === 'APPROVED');
  return (
    <>
      <PageHeader title={isOwner ? 'Wastage & Loss' : 'Wastage Reporting'} subtitle={isOwner ? 'Approved wastage deducts the batch and is valued at its actual unit cost' : 'Report damaged, expired or missing stock for Owner approval'} icon={<DeleteSweepIcon />}
        actions={<Button variant="contained" color="error" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Report wastage</Button>} />
      {isOwner && <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} md={4}><StatCard label="Pending approval" value={(data || []).filter((w) => w.status === 'PENDING').length} color="warning.main" /></Grid>
        <Grid item xs={6} md={4}><StatCard label="Approved units" value={approved.reduce((s, w) => s + w.quantity, 0)} /></Grid>
        <Grid item xs={12} md={4}><StatCard label="Total recorded loss" value={money(approved.reduce((s, w) => s + Number(w.estimatedLoss || 0), 0))} color="error.main" /></Grid>
      </Grid>}
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} defaultSort={{ key: 'wastageDate', dir: 'desc' }} initialFilters={{ status: sp.get('status') || '' }}
        searchKeys={[(w) => w.product?.name, (w) => w.batch?.batchNumber, 'remarks', (w) => w.reportedBy?.fullName]}
        filters={[
          { key: 'status', label: 'Status', options: ['PENDING', 'APPROVED', 'REJECTED'].map((v) => ({ value: v, label: label(v) })) },
          { key: 'reason', label: 'Reason', options: WASTAGE_REASONS.map((v) => ({ value: v, label: label(v) })) },
        ]}
        columns={[
          { key: 'product', label: 'Product · batch', mobile: 'title', sort: (w) => w.product?.name, render: (w) => <Typography variant="body2" fontWeight={600}>{w.product?.name} · {w.batch?.batchNumber}<DemoChip show={w.demo} /></Typography> },
          { key: 'wastageDate', label: 'Date', render: (w) => date(w.wastageDate) },
          { key: 'quantity', label: 'Qty', align: 'right' },
          { key: 'reason', label: 'Reason', render: (w) => label(w.reason) },
          ...(isOwner ? [{ key: 'estimatedLoss', label: 'Est. loss', align: 'right', render: (w) => money(w.estimatedLoss) }] : []),
          { key: 'reportedBy', label: 'Reported by', sort: (w) => w.reportedBy?.fullName, render: (w) => w.reportedBy?.fullName },
          { key: 'status', label: 'Status', render: (w) => <StatusChip value={w.status} /> },
          { key: 'remarks', label: 'Remarks', wide: true, render: (w) => [w.remarks, w.decisionNote && `Decision: ${w.decisionNote}`].filter(Boolean).join(' · ') || '—' },
        ]}
        actions={isOwner ? (w) => w.status === 'PENDING' && <>
          <Tooltip title="Approve"><IconButton size="small" onClick={() => decide(w, true)}><CheckIcon fontSize="small" color="success" /></IconButton></Tooltip>
          <Tooltip title="Reject"><IconButton size="small" onClick={() => decide(w, false)}><CloseIcon fontSize="small" color="error" /></IconButton></Tooltip>
        </> : undefined}
        empty={{ title: 'No wastage recorded', message: 'Report damaged, thawed, expired or missing stock here.' }} />
      <FormDialog open={open} title="Report wastage" onClose={() => setOpen(false)} submitLabel="Submit report"
        subtitle={isOwner ? 'Owner reports are approved immediately.' : 'Your report will be sent to the Owner for approval.'}
        initial={{ wastageDate: today() }}
        fields={[
          { name: 'batchId', label: 'Batch', type: 'select', required: true, options: batchOpts },
          { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1, step: 1, sm: 6 },
          { name: 'reason', label: 'Reason', type: 'select', required: true, options: WASTAGE_REASONS.map((v) => ({ value: v, label: label(v) })), sm: 6 },
          { name: 'wastageDate', label: 'Date', type: 'date', sm: 6, maxDate: today() },
          { name: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
        validate={(v) => { const b = (batches.data || []).find((x) => x.id === v.batchId); return b && Number(v.quantity) > b.availableQuantity ? { quantity: `Only ${b.availableQuantity} available in this batch` } : {}; }}
        onSubmit={async (v) => { await api.post('/api/wastage', v); success('Wastage reported'); setOpen(false); reload(); batches.reload(); }} />
      {dialog}
    </>
  );
}
