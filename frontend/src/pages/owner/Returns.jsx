import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, IconButton, Tooltip, Typography } from '@mui/material';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturnOutlined';
import AddIcon from '@mui/icons-material/Add';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import { PageHeader, StatusChip, DemoChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import api from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, date, label, today } from '../../utils/format';

export default function Returns() {
  const { isOwner } = useAuth();
  const [sp] = useSearchParams();
  const { data, loading, error, reload } = useApi('/api/returns', null, { initial: [] });
  const lk = useLookups('customers', ...(isOwner ? ['suppliers'] : []));
  const batches = useApi('/api/inventory/batches', { includeEmpty: true }, { initial: [] });
  const [open, setOpen] = useState(false);
  const [decide, setDecide] = useState(null);
  const [custId, setCustId] = useState(null);
  const profile = useApi(custId ? `/api/customers/${custId}/profile` : null, null, { initial: null });
  const { success } = useNotify();
  useEffect(() => { if (sp.get('new') === '1') setOpen(true); }, [sp]);

  const supplyOpts = (profile.data?.supplies || []).filter((s) => s.quantity - (s.returned || 0) > 0).map((s) => ({ value: s.supplyItemId, label: `${date(s.date)} · ${s.product} · ${s.batch} (${s.quantity - (s.returned || 0)} returnable)` }));
  const batchOpts = (batches.data || []).map((b) => ({ value: b.id, label: `${b.productName} · ${b.batchNumber} (avail ${b.availableQuantity})` }));

  return (
    <>
      <PageHeader title="Returns" subtitle="Returned stock is quarantined until the Owner inspects and approves it" icon={<AssignmentReturnIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Record return</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} defaultSort={{ key: 'returnDate', dir: 'desc' }} initialFilters={{ status: sp.get('status') || '' }}
        searchKeys={[(r) => r.product?.name, (r) => r.batch?.batchNumber, (r) => r.customer?.businessName, (r) => r.supplier?.name, 'reason']}
        filters={[
          { key: 'returnType', label: 'Type', options: [{ value: 'CUSTOMER', label: 'Customer' }, { value: 'SUPPLIER', label: 'Supplier' }] },
          { key: 'status', label: 'Status', options: ['PENDING', 'APPROVED_RESTOCK', 'APPROVED_DISCARD', 'APPROVED', 'REJECTED'].map((v) => ({ value: v, label: label(v) })) },
        ]}
        columns={[
          { key: 'product', label: 'Product · batch', mobile: 'title', sort: (r) => r.product?.name, render: (r) => <Typography variant="body2" fontWeight={600}>{r.product?.name} · {r.batch?.batchNumber}<DemoChip show={r.demo} /></Typography> },
          { key: 'returnType', label: 'Type', render: (r) => label(r.returnType) },
          { key: 'party', label: 'From / to', sort: (r) => r.customer?.businessName || r.supplier?.name, render: (r) => r.customer?.businessName || r.supplier?.name || '—' },
          { key: 'returnDate', label: 'Date', render: (r) => date(r.returnDate) },
          { key: 'quantity', label: 'Qty', align: 'right' },
          ...(isOwner ? [{ key: 'unitPrice', label: 'Value', align: 'right', render: (r) => money((r.unitPrice ?? r.unitCost ?? 0) * r.quantity) }] : []),
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
          { key: 'reason', label: 'Reason / inspection', wide: true, render: (r) => [r.reason, r.inspectionNote].filter(Boolean).join(' · ') || '—' },
        ]}
        actions={isOwner ? (r) => r.status === 'PENDING' && <Tooltip title="Inspect & decide"><IconButton size="small" onClick={() => setDecide(r)}><FactCheckIcon fontSize="small" color="secondary" /></IconButton></Tooltip> : undefined}
        empty={{ title: 'No returns recorded', message: 'Customer returns and returns to suppliers appear here.' }} />
      <FormDialog open={open} title="Record return" onClose={() => { setOpen(false); setCustId(null); }} submitLabel="Record return"
        initial={{ returnType: 'CUSTOMER', returnDate: today() }}
        onValuesChange={(v) => { const id = v.returnType === 'CUSTOMER' ? v.customerId || null : null; if (id !== custId) setCustId(id); }}
        fields={[
          { name: 'returnType', label: 'Return type', type: 'select', required: true, sm: 6, options: [{ value: 'CUSTOMER', label: 'Customer return (goods coming back)' }, ...(isOwner ? [{ value: 'SUPPLIER', label: 'Return to supplier' }] : [])] },
          { name: 'returnDate', label: 'Return date', type: 'date', sm: 6, maxDate: today() },
          { name: 'customerId', label: 'Customer', type: 'select', options: lk.customerOpts, hidden: (v) => v.returnType !== 'CUSTOMER' },
          { name: 'supplyItemId', label: 'Supplied item being returned', type: 'select', options: supplyOpts, hidden: (v) => v.returnType !== 'CUSTOMER' || !v.customerId, helper: 'Links the return to the original supply and batch' },
          { name: 'supplierId', label: 'Supplier', type: 'select', options: lk.supplierOpts, hidden: (v) => v.returnType !== 'SUPPLIER' },
          { name: 'batchId', label: 'Batch', type: 'select', options: batchOpts, hidden: (v) => v.returnType === 'CUSTOMER' && v.supplyItemId, helper: 'For supplier returns, the batch the goods are taken from' },
          { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1, step: 1, sm: 6 },
          { name: 'reason', label: 'Reason', type: 'textarea' },
        ]}
        validate={(v) => {
          const e = {};
          if (v.returnType === 'CUSTOMER' && !v.customerId) e.customerId = 'Select the customer';
          if (v.returnType === 'SUPPLIER' && !v.supplierId) e.supplierId = 'Select the supplier';
          if (!v.batchId && !v.supplyItemId) e.batchId = 'Select the batch';
          if (v.returnType === 'CUSTOMER' && v.supplyItemId) {
            const s = (profile.data?.supplies || []).find((x) => x.supplyItemId === v.supplyItemId);
            const left = s ? s.quantity - (s.returned || 0) : 0;
            if (s && Number(v.quantity) > left) e.quantity = `Only ${left} can still be returned`;
          }
          return e;
        }}
        onSubmit={async (v) => {
          let batchId = v.batchId;
          if (v.returnType === 'CUSTOMER' && v.supplyItemId) batchId = profile.data.supplies.find((s) => s.supplyItemId === v.supplyItemId)?.batchId;
          await api.post('/api/returns', { ...v, batchId, customerId: v.returnType === 'CUSTOMER' ? v.customerId : null, supplierId: v.returnType === 'SUPPLIER' ? v.supplierId : null, supplyItemId: v.returnType === 'CUSTOMER' ? v.supplyItemId : null });
          success('Return recorded – waiting for inspection'); setOpen(false); setCustId(null); reload(); batches.reload();
        }} />
      <FormDialog open={!!decide} title={`Inspect return – ${decide?.product?.name || ''}`} maxWidth="xs" onClose={() => setDecide(null)} submitLabel="Save decision"
        subtitle={decide ? `${decide.quantity} unit(s) of batch ${decide.batch?.batchNumber}` : ''}
        fields={[
          { name: 'decision', label: 'Decision', type: 'select', required: true, options: decide?.returnType === 'SUPPLIER'
            ? [{ value: 'APPROVE', label: 'Approve (deduct from stock)' }, { value: 'REJECT', label: 'Reject' }]
            : [{ value: 'RESTOCK', label: 'Good – restock as sellable' }, { value: 'DISCARD', label: 'Damaged – accept and discard' }, { value: 'REJECT', label: 'Reject return' }] },
          { name: 'note', label: 'Inspection note', type: 'textarea' },
        ]}
        onSubmit={async (v) => { await api.post(`/api/returns/${decide.id}/decision`, v); success('Decision saved'); setDecide(null); reload(); }} />
    </>
  );
}
