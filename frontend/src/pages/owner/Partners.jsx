import { useState } from 'react';
import { Box, Button, Drawer, IconButton, Tooltip, Typography, Divider, Table, TableBody, TableCell, TableHead, TableRow, Grid } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import BlockIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutline';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { PageHeader, StatusChip, DemoChip, KeyValue, Loading, StatCard } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, date, label } from '../../utils/format';

function MiniTable({ cols, rows, empty }) {
  if (!rows?.length) return <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{empty}</Typography>;
  return (
    <Box sx={{ overflowX: 'auto' }}><Table size="small"><TableHead><TableRow>{cols.map(([h]) => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead>
      <TableBody>{rows.map((r, i) => <TableRow key={r.id || r.supplyItemId || i}>{cols.map(([h, f]) => <TableCell key={h}>{f(r)}</TableCell>)}</TableRow>)}</TableBody></Table></Box>
  );
}

function ProfileDrawer({ kind, id, onClose }) {
  const { isOwner } = useAuth();
  const { data, loading } = useApi(id ? `/api/${kind}/${id}/profile` : null, null);
  const c = data?.customer || data?.supplier;
  return (
    <Drawer anchor="right" open={!!id} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 720 } } }}>
      <Box sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">{c ? c.businessName || c.name : 'Profile'}</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton>
        </Box>
        {loading || !data ? <Loading /> : kind === 'customers' ? (
          <>
            <KeyValue items={[['Contact person', c.contactPerson], ['Phone', c.phone], ['Type', label(c.customerType)], ['Location', c.location], ['Address', c.address], ['Remarks', c.remarks]]} />
            <Grid container spacing={1.5} sx={{ my: 1.5 }}>
              <Grid item xs={4}><StatCard label="Supplies" value={data.supplyCount} /></Grid>
              <Grid item xs={4}><StatCard label="Units" value={data.totalQuantity} /></Grid>
              <Grid item xs={4}><StatCard label="Value" value={money(data.totalValue)} /></Grid>
            </Grid>
            <Typography variant="subtitle2">Products supplied</Typography>
            <MiniTable rows={data.supplies} empty="No supplies yet." cols={[['Date', (r) => date(r.date)], ['Product', (r) => r.product], ['Batch', (r) => r.batch], ['Qty', (r) => r.quantity], ['Returned', (r) => r.returned || 0], ['Value', (r) => money(r.value)], ['Ref', (r) => r.reference || '—']]} />
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2">Returns ({data.returnedQuantity} units)</Typography>
            <MiniTable rows={data.returns} empty="No returns." cols={[['Date', (r) => date(r.returnDate)], ['Product', (r) => r.product?.name], ['Qty', (r) => r.quantity], ['Status', (r) => <StatusChip value={r.status} />], ['Reason', (r) => r.reason || '—']]} />
          </>
        ) : (
          <>
            <KeyValue items={[['Contact person', c.contactPerson], ['Phone', c.phone], ['Email', c.email], ['Payment terms', c.paymentTerms], ['Products supplied', c.productsSupplied], ['Address', c.address]]} />
            <Grid container spacing={1.5} sx={{ my: 1.5 }}>
              <Grid item xs={4}><StatCard label="Purchases" value={data.purchaseCount} /></Grid>
              <Grid item xs={4}><StatCard label="Value" value={isOwner ? money(data.totalValue) : '—'} /></Grid>
              <Grid item xs={4}><StatCard label="Last delivery" value={date(data.lastDelivery)} /></Grid>
            </Grid>
            {isOwner && <><Typography variant="subtitle2">Purchases</Typography>
              <MiniTable rows={data.purchases} empty="No purchases yet." cols={[['Date', (r) => date(r.purchaseDate)], ['Invoice', (r) => r.invoiceNumber || '—'], ['Items', (r) => r.items?.length], ['Total', (r) => money(r.totalAmount)], ['Status', (r) => <StatusChip value={r.status} />]]} />
              <Divider sx={{ my: 2 }} /></>}
            <Typography variant="subtitle2">Received batches</Typography>
            <MiniTable rows={data.batches} empty="No batches." cols={[['Received', (r) => date(r.receivedDate)], ['Product', (r) => r.product?.name], ['Batch', (r) => r.batchNumber], ['Qty', (r) => r.receivedQuantity], ['Expiry', (r) => date(r.expiryDate)]]} />
          </>
        )}
      </Box>
    </Drawer>
  );
}

const CUSTOMER_FIELDS = (types) => [
  { name: 'businessName', label: 'Business name', required: true, sm: 6 },
  { name: 'contactPerson', label: 'Contact person', sm: 6 },
  { name: 'phone', label: 'Phone', sm: 6, pattern: /^[0-9 +()-]{7,20}$/, patternMessage: 'Enter a valid phone number' },
  { name: 'customerType', label: 'Customer type', type: 'select', sm: 6, options: types },
  { name: 'location', label: 'Location / area', sm: 6 },
  { name: 'active', label: 'Active', type: 'switch', sm: 6 },
  { name: 'address', label: 'Address', type: 'textarea' },
  { name: 'remarks', label: 'Remarks', type: 'textarea' },
];
const SUPPLIER_FIELDS = [
  { name: 'name', label: 'Supplier name', required: true, sm: 6 },
  { name: 'contactPerson', label: 'Contact person', sm: 6 },
  { name: 'phone', label: 'Phone', sm: 6, pattern: /^[0-9 +()-]{7,20}$/, patternMessage: 'Enter a valid phone number' },
  { name: 'email', label: 'Email', type: 'email', sm: 6 },
  { name: 'paymentTerms', label: 'Payment terms', sm: 6, placeholder: 'e.g. 15 days credit' },
  { name: 'active', label: 'Active', type: 'switch', sm: 6 },
  { name: 'productsSupplied', label: 'Products supplied', type: 'textarea' },
  { name: 'address', label: 'Address', type: 'textarea' },
  { name: 'remarks', label: 'Remarks', type: 'textarea' },
];

export function PartnerPage({ kind }) {
  const isCust = kind === 'customers';
  const { isOwner } = useAuth();
  const { data, loading, error, reload } = useApi(`/api/${kind}`, null, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const [view, setView] = useState(null);
  const { success, error: showErr } = useNotify();
  const types = ['SUPERMARKET', 'SHOP', 'RESTAURANT', 'HOTEL', 'CATERER', 'DISTRIBUTOR', 'OTHER'].map((v) => ({ value: v, label: label(v) }));
  const toggle = async (r) => { try { await api.patch(`/api/${kind}/${r.id}/active`, null, { params: { value: !r.active } }); success('Status updated'); reload(); } catch (e) { showErr(errorMessage(e)); } };
  const nameOf = (r) => (isCust ? r.businessName : r.name);
  return (
    <>
      <PageHeader title={isCust ? 'Customers' : 'Suppliers'} subtitle={isCust ? 'Supermarkets, shops, restaurants and hotels you supply' : 'Companies you purchase stock from'}
        actions={isOwner && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({})}>{isCust ? 'Add customer' : 'Add supplier'}</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} onRowClick={(r) => setView(r.id)}
        searchKeys={isCust ? ['businessName', 'contactPerson', 'phone', 'location'] : ['name', 'contactPerson', 'phone', 'email', 'productsSupplied']}
        filters={[...(isCust ? [{ key: 'customerType', label: 'Type', options: types }] : []), { key: 'active', label: 'Status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }]}
        columns={[
          { key: isCust ? 'businessName' : 'name', label: isCust ? 'Business' : 'Supplier', mobile: 'title', render: (r) => <Box><Typography variant="body2" fontWeight={600}>{nameOf(r)}<DemoChip show={r.demo} /></Typography><Typography variant="caption" color="text.secondary">{r.contactPerson || ''}</Typography></Box> },
          { key: 'phone', label: 'Phone' },
          ...(isCust ? [{ key: 'customerType', label: 'Type', render: (r) => label(r.customerType) }, { key: 'location', label: 'Location' }]
            : [{ key: 'email', label: 'Email' }, { key: 'paymentTerms', label: 'Payment terms' }]),
          { key: 'active', label: 'Status', render: (r) => <StatusChip value={r.active ? 'ACTIVE' : 'BLOCKED'} text={r.active ? 'Active' : 'Inactive'} /> },
        ]}
        actions={(r) => <>
          <Tooltip title="Profile & history"><IconButton size="small" onClick={() => setView(r.id)}><VisibilityIcon fontSize="small" /></IconButton></Tooltip>
          {isOwner && <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ row: r })}><EditIcon fontSize="small" /></IconButton></Tooltip>}
          {isOwner && <Tooltip title={r.active ? 'Deactivate' : 'Activate'}><IconButton size="small" onClick={() => toggle(r)}>{r.active ? <BlockIcon fontSize="small" color="warning" /> : <CheckCircleIcon fontSize="small" color="success" />}</IconButton></Tooltip>}
        </>}
        empty={{ title: isCust ? 'No customers yet' : 'No suppliers yet', message: isCust ? 'Add the shops and businesses you supply.' : 'Add suppliers such as Vadilal International Ltd.' }} />
      <FormDialog open={!!dlg} title={`${dlg?.row ? 'Edit' : 'Add'} ${isCust ? 'customer' : 'supplier'}`} maxWidth="md" onClose={() => setDlg(null)}
        fields={isCust ? CUSTOMER_FIELDS(types) : SUPPLIER_FIELDS} initial={dlg?.row || { active: true }}
        onSubmit={async (v) => { if (dlg.row) await api.put(`/api/${kind}/${dlg.row.id}`, v); else await api.post(`/api/${kind}`, v); success('Saved'); setDlg(null); reload(); }} />
      <ProfileDrawer kind={kind} id={view} onClose={() => setView(null)} />
    </>
  );
}
