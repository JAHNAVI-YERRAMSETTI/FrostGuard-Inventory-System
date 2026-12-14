import { useEffect, useState } from 'react';
import { Box, Button, Card, CardContent, Chip, Grid, IconButton, Stack, Tooltip, Typography, Divider } from '@mui/material';
import AcUnitIcon from '@mui/icons-material/AcUnitOutlined';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import BlockIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutline';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import ThermostatIcon from '@mui/icons-material/ThermostatOutlined';
import WarehouseIcon from '@mui/icons-material/WarehouseOutlined';
import { PageHeader, StatusChip, DemoChip, Loading, ErrorState, EmptyState } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import TabsBar, { useTab } from '../../components/TabsBar';
import useApi from '../../hooks/useApi';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, number, date, dateTime, label, nowLocal, today, LOCATION_TYPES } from '../../utils/format';

function LocationStock({ onTransfer }) {
  const { isOwner } = useAuth();
  const { data, loading, error, reload } = useApi('/api/locations/stock', null, { initial: [] });
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data.length) return <Card><EmptyState title="No storage locations yet" message="Add freezers such as Freezer 1 – Ice Cream." /></Card>;
  return (
    <Grid container spacing={2}>
      {data.map((l) => (
        <Grid item xs={12} sm={6} lg={4} key={l.locationId ?? 'none'}>
          <Card sx={{ height: '100%' }}><CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Box><Typography variant="subtitle1" fontWeight={700}>{l.name}</Typography><Typography variant="caption" color="text.secondary">{l.type ? label(l.type) : ''}{l.minTemp != null ? ` · ${l.minTemp}°C to ${l.maxTemp}°C` : ''}</Typography></Box>
              {!l.active && <Chip size="small" label="Inactive" />}
            </Box>
            <Stack direction="row" spacing={3} sx={{ my: 1.5 }}>
              <Box><Typography variant="caption" color="text.secondary">Units</Typography><Typography fontWeight={700}>{number(l.totalQuantity)}{l.capacity ? ` / ${number(l.capacity)}` : ''}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Batches</Typography><Typography fontWeight={700}>{l.batchCount}</Typography></Box>
              {isOwner && <Box><Typography variant="caption" color="text.secondary">Value</Typography><Typography fontWeight={700}>{money(l.stockValue)}</Typography></Box>}
            </Stack>
            <Divider sx={{ mb: 1 }} />
            {l.products.length ? l.products.map((p) => <Box key={p.product} sx={{ display: 'flex', justifyContent: 'space-between', py: .25 }}><Typography variant="body2">{p.product}</Typography><Typography variant="body2" fontWeight={600}>{p.quantity}</Typography></Box>)
              : <Typography variant="body2" color="text.secondary">Empty</Typography>}
          </CardContent></Card>
        </Grid>
      ))}
      {isOwner && <Grid item xs={12}><Button variant="outlined" startIcon={<SwapHorizIcon />} onClick={onTransfer}>Transfer stock between locations</Button></Grid>}
    </Grid>
  );
}

function Locations() {
  const { data, loading, error, reload } = useApi('/api/locations', null, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const { success, error: showErr } = useNotify();
  const toggle = async (l) => { try { await api.patch(`/api/locations/${l.id}/active`, null, { params: { value: !l.active } }); success('Updated'); reload(); } catch (e) { showErr(errorMessage(e)); } };
  return (
    <>
      <Box sx={{ mb: 2 }}><Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({})}>Add location</Button></Box>
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['name', 'type', 'description']}
        columns={[
          { key: 'name', label: 'Location', mobile: 'title', render: (l) => <Typography variant="body2" fontWeight={600}>{l.name}<DemoChip show={l.demo} /></Typography> },
          { key: 'type', label: 'Type', render: (l) => label(l.type) },
          { key: 'description', label: 'Description', wide: true },
          { key: 'capacity', label: 'Capacity', align: 'right' },
          { key: 'range', label: 'Allowed temp.', sortable: false, render: (l) => (l.minTemp != null || l.maxTemp != null ? `${l.minTemp ?? '–'}°C to ${l.maxTemp ?? '–'}°C` : 'Not set') },
          { key: 'active', label: 'Status', render: (l) => <StatusChip value={l.active ? 'ACTIVE' : 'BLOCKED'} text={l.active ? 'Active' : 'Inactive'} /> },
        ]}
        actions={(l) => <>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ row: l })}><EditIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title={l.active ? 'Deactivate' : 'Activate'}><IconButton size="small" onClick={() => toggle(l)}>{l.active ? <BlockIcon fontSize="small" color="warning" /> : <CheckCircleIcon fontSize="small" color="success" />}</IconButton></Tooltip>
        </>}
        empty={{ title: 'No storage locations yet' }} />
      <FormDialog open={!!dlg} title={dlg?.row ? 'Edit location' : 'Add storage location'} onClose={() => setDlg(null)} initial={dlg?.row || { type: 'FREEZER', active: true }}
        fields={[
          { name: 'name', label: 'Name', required: true, sm: 6, placeholder: 'e.g. Freezer 1 – Ice Cream' },
          { name: 'type', label: 'Type', type: 'select', sm: 6, options: LOCATION_TYPES.map((v) => ({ value: v, label: label(v) })) },
          { name: 'capacity', label: 'Capacity (units)', type: 'number', min: 0, step: 1, sm: 4 },
          { name: 'minTemp', label: 'Min temp (°C)', type: 'number', sm: 4 },
          { name: 'maxTemp', label: 'Max temp (°C)', type: 'number', sm: 4 },
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'active', label: 'Active', type: 'switch' },
        ]}
        validate={(v) => (v.minTemp !== '' && v.maxTemp !== '' && v.minTemp != null && v.maxTemp != null && Number(v.minTemp) >= Number(v.maxTemp) ? { maxTemp: 'Max must be above min' } : {})}
        onSubmit={async (v) => { if (dlg.row) await api.put(`/api/locations/${dlg.row.id}`, v); else await api.post('/api/locations', v); success('Location saved'); setDlg(null); reload(); }} />
    </>
  );
}

function Temperatures({ openNew }) {
  const { can } = useAuth();
  const { data, loading, error, reload } = useApi('/api/temperatures', null, { initial: [] });
  const locs = useApi('/api/locations', null, { initial: [] });
  const [open, setOpen] = useState(openNew);
  const { success } = useNotify();
  return (
    <>
      {can('TEMPERATURE_RECORD') && <Box sx={{ mb: 2 }}><Button variant="contained" startIcon={<ThermostatIcon />} onClick={() => setOpen(true)}>Record temperature</Button></Box>}
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} defaultSort={{ key: 'recordedAt', dir: 'desc' }} searchKeys={[(t) => t.location?.name, 'remarks', (t) => t.recordedBy?.fullName]}
        filters={[{ key: 'outOfRange', label: 'Reading', options: [{ value: 'true', label: 'Out of range' }, { value: 'false', label: 'Within limits' }] }]}
        columns={[
          { key: 'location', label: 'Freezer', mobile: 'title', sort: (t) => t.location?.name, render: (t) => <Typography variant="body2" fontWeight={600}>{t.location?.name}<DemoChip show={t.demo} /></Typography> },
          { key: 'temperature', label: 'Temperature', align: 'right', render: (t) => <Typography variant="body2" fontWeight={700} color={t.outOfRange ? 'error.main' : 'text.primary'}>{t.temperature}°C</Typography> },
          { key: 'outOfRange', label: 'Status', render: (t) => <StatusChip value={t.outOfRange ? 'CRITICAL' : 'OK'} text={t.outOfRange ? 'Out of range' : 'OK'} /> },
          { key: 'recordedAt', label: 'Recorded at', render: (t) => dateTime(t.recordedAt) },
          { key: 'recordedBy', label: 'By', sort: (t) => t.recordedBy?.fullName, render: (t) => t.recordedBy?.fullName },
          { key: 'remarks', label: 'Remarks', wide: true },
        ]}
        empty={{ title: 'No temperature readings yet', message: 'Record freezer readings manually; readings outside the configured limits are flagged.' }} />
      <FormDialog open={open} title="Record freezer temperature" maxWidth="xs" onClose={() => setOpen(false)} initial={{ recordedAt: nowLocal() }}
        fields={[
          { name: 'locationId', label: 'Freezer', type: 'select', required: true, options: (locs.data || []).filter((l) => l.active).map((l) => ({ value: l.id, label: `${l.name}${l.minTemp != null ? ` (${l.minTemp} to ${l.maxTemp}°C)` : ''}` })) },
          { name: 'temperature', label: 'Temperature (°C)', type: 'number', required: true, min: -60, max: 40 },
          { name: 'recordedAt', label: 'Date & time', type: 'datetime' },
          { name: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
        onSubmit={async (v) => { const { data: t } = await api.post('/api/temperatures', v); success(t.outOfRange ? 'Recorded – reading is OUTSIDE the allowed range!' : 'Temperature recorded'); setOpen(false); reload(); }} />
    </>
  );
}

function Transfers({ trigger }) {
  const { isOwner } = useAuth();
  const { data, loading, error, reload } = useApi('/api/inventory/transfers', null, { initial: [] });
  const batches = useApi(isOwner ? '/api/inventory/batches' : null, null, { initial: [] });
  const locs = useApi('/api/locations', null, { initial: [] });
  const [open, setOpen] = useState(false);
  const { success } = useNotify();
  useEffect(() => { if (trigger) setOpen(true); }, [trigger]);
  return (
    <>
      {isOwner && <Box sx={{ mb: 2 }}><Button variant="contained" startIcon={<SwapHorizIcon />} onClick={() => setOpen(true)}>New transfer</Button></Box>}
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} defaultSort={{ key: 'transferDate', dir: 'desc' }}
        searchKeys={[(t) => t.sourceBatch?.product?.name, (t) => t.sourceBatch?.batchNumber, (t) => t.fromLocation?.name, (t) => t.toLocation?.name]}
        columns={[
          { key: 'product', label: 'Product · batch', mobile: 'title', sort: (t) => t.sourceBatch?.product?.name, render: (t) => <Typography variant="body2" fontWeight={600}>{t.sourceBatch?.product?.name} · {t.sourceBatch?.batchNumber}</Typography> },
          { key: 'quantity', label: 'Qty', align: 'right' },
          { key: 'from', label: 'From', sort: (t) => t.fromLocation?.name, render: (t) => t.fromLocation?.name || 'Unassigned' },
          { key: 'to', label: 'To', sort: (t) => t.toLocation?.name, render: (t) => t.toLocation?.name },
          { key: 'transferDate', label: 'Date', render: (t) => date(t.transferDate) },
          { key: 'user', label: 'By', render: (t) => t.user?.fullName },
          { key: 'remarks', label: 'Remarks', wide: true },
        ]}
        empty={{ title: 'No transfers yet', message: 'Transfers move stock between freezers without changing total stock.' }} />
      <FormDialog open={open} title="Transfer stock" onClose={() => setOpen(false)} subtitle="Total business stock does not change." initial={{ transferDate: today() }}
        fields={[
          { name: 'batchId', label: 'Batch', type: 'select', required: true, options: (batches.data || []).filter((b) => b.availableQuantity > 0).map((b) => ({ value: b.id, label: `${b.productName} · ${b.batchNumber} – ${b.availableQuantity} in ${b.locationName || 'Unassigned'}` })) },
          { name: 'toLocationId', label: 'Destination', type: 'select', required: true, options: (locs.data || []).filter((l) => l.active).map((l) => ({ value: l.id, label: l.name })), sm: 6 },
          { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1, step: 1, sm: 6 },
          { name: 'transferDate', label: 'Date', type: 'date', sm: 6 },
          { name: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
        validate={(v) => { const b = (batches.data || []).find((x) => x.id === v.batchId); const e = {}; if (b && Number(v.quantity) > b.availableQuantity) e.quantity = `Only ${b.availableQuantity} available`; if (b && b.locationId === v.toLocationId) e.toLocationId = 'Batch is already there'; return e; }}
        onSubmit={async (v) => { await api.post('/api/inventory/transfers', v); success('Stock transferred'); setOpen(false); reload(); batches.reload(); }} />
    </>
  );
}

export default function Storage() {
  const { isOwner, can } = useAuth();
  const tabs = [
    { value: 'stock', label: 'Location-wise stock', icon: <WarehouseIcon /> },
    isOwner && { value: 'locations', label: 'Freezers & locations', icon: <AcUnitIcon /> },
    { value: 'temperature', label: 'Temperature log', icon: <ThermostatIcon /> },
    (isOwner || can('STORAGE_VIEW')) && { value: 'transfers', label: 'Transfers', icon: <SwapHorizIcon /> },
  ].filter(Boolean);
  const [tab, setTab, sp] = useTab(can('STORAGE_VIEW') ? 'stock' : 'temperature');
  const [trig, setTrig] = useState(0);
  return (
    <>
      <PageHeader title="Freezer & Storage" subtitle="Where every batch is kept, freezer temperatures and stock transfers" icon={<AcUnitIcon />} />
      <TabsBar value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'stock' && <LocationStock onTransfer={() => { setTab('transfers'); setTrig(Date.now()); }} />}
      {tab === 'locations' && isOwner && <Locations />}
      {tab === 'temperature' && <Temperatures openNew={sp.get('new') === '1'} />}
      {tab === 'transfers' && <Transfers trigger={trig} />}
    </>
  );
}
