import { useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography, useMediaQuery } from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import AddIcon from '@mui/icons-material/Add';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { PageHeader, StatusChip, DemoChip, KeyValue } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { date, dateTime, today } from '../../utils/format';

function AuditSheet({ id, onClose, onChanged }) {
  const { data: a, loading, reload, setData } = useApi(id ? `/api/audits/${id}` : null, null);
  const full = useMediaQuery((t) => t.breakpoints.down('md'));
  const [err, setErr] = useState(null);
  const [confirm, dialog] = useConfirm();
  const { success } = useNotify();
  const draft = a?.status === 'DRAFT';
  const setItem = (iid, patch) => setData({ ...a, items: a.items.map((i) => (i.id === iid ? { ...i, ...patch } : i)) });
  const save = async (silent) => {
    setErr(null);
    try {
      const { data } = await api.put(`/api/audits/${a.id}/counts`, { items: a.items.map((i) => ({ itemId: i.id, physicalQuantity: i.physicalQuantity === '' || i.physicalQuantity == null ? i.systemQuantity : Number(i.physicalQuantity), reason: i.reason || null })) });
      setData(data); if (!silent) success('Counts saved'); return true;
    } catch (e) { setErr(errorMessage(e)); return false; }
  };
  const complete = async () => {
    if (!(await save(true))) return;
    if (!(await confirm({ title: 'Complete audit?', message: 'Differences are applied as AUDIT CORRECTION movements. This cannot be edited afterwards.', confirmLabel: 'Complete & apply' }))) return;
    try { await api.post(`/api/audits/${a.id}/complete`); success('Audit completed – corrections applied'); reload(); onChanged(); } catch (e) { setErr(errorMessage(e)); }
  };
  const cancel = async () => {
    if (!(await confirm({ title: 'Cancel audit?', confirmLabel: 'Cancel audit', color: 'error' }))) return;
    try { await api.post(`/api/audits/${a.id}/cancel`); reload(); onChanged(); } catch (e) { setErr(errorMessage(e)); }
  };
  return (
    <Dialog open={!!id} onClose={onClose} maxWidth="lg" fullWidth fullScreen={full}>
      {a && !loading && <>
        <DialogTitle sx={{ fontWeight: 700 }}>Stock audit #{a.id} <StatusChip value={a.status} /></DialogTitle>
        <DialogContent dividers>
          <KeyValue items={[['Date', date(a.auditDate)], ['Location', a.location?.name || 'All locations'], ['Created by', a.createdBy?.fullName], ['Completed', a.completedAt ? `${dateTime(a.completedAt)} by ${a.completedBy?.fullName}` : '—'], ['Remarks', a.remarks]]} />
          {err && <Alert severity="error" sx={{ mt: 2 }}>{err}</Alert>}
          {draft && <Alert severity="info" sx={{ mt: 2 }}>Enter the physical count for each batch. Leave blank if it matches the system quantity. Give a reason for any difference.</Alert>}
          <Box sx={{ overflowX: 'auto', mt: 2 }}>
            <Table size="small">
              <TableHead><TableRow><TableCell>Product · batch</TableCell><TableCell>Location</TableCell><TableCell align="right">System</TableCell><TableCell align="right" width={110}>Physical</TableCell><TableCell align="right">Difference</TableCell><TableCell>Reason</TableCell></TableRow></TableHead>
              <TableBody>{a.items.map((i) => {
                const diff = i.physicalQuantity === '' || i.physicalQuantity == null ? 0 : Number(i.physicalQuantity) - i.systemQuantity;
                return (
                  <TableRow key={i.id}>
                    <TableCell>{i.batch?.product?.name} · {i.batch?.batchNumber}</TableCell>
                    <TableCell>{i.batch?.location?.name || '—'}</TableCell>
                    <TableCell align="right">{i.systemQuantity}</TableCell>
                    <TableCell align="right">{draft ? <TextField size="small" type="number" value={i.physicalQuantity ?? ''} inputProps={{ min: 0 }} onChange={(e) => setItem(i.id, { physicalQuantity: e.target.value })} /> : i.physicalQuantity}</TableCell>
                    <TableCell align="right"><Typography variant="body2" fontWeight={700} color={diff < 0 ? 'error.main' : diff > 0 ? 'success.main' : 'text.secondary'}>{diff > 0 ? '+' : ''}{diff}</Typography></TableCell>
                    <TableCell>{draft ? <TextField size="small" value={i.reason || ''} onChange={(e) => setItem(i.id, { reason: e.target.value })} placeholder={diff ? 'Required' : ''} /> : i.reason || '—'}</TableCell>
                  </TableRow>
                );
              })}</TableBody>
            </Table>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          {draft && <Button color="error" onClick={cancel}>Cancel audit</Button>}
          <Box sx={{ flex: 1 }} />
          <Button color="inherit" onClick={onClose}>Close</Button>
          {draft && <Button variant="outlined" onClick={() => save(false)}>Save counts</Button>}
          {draft && <Button variant="contained" onClick={complete}>Complete audit</Button>}
        </DialogActions>
      </>}
      {dialog}
    </Dialog>
  );
}

export default function Audits() {
  const { data, loading, error, reload } = useApi('/api/audits', null, { initial: [] });
  const lk = useLookups('locations');
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(null);
  const { success } = useNotify();
  return (
    <>
      <PageHeader title="Stock Audit" subtitle="Compare physical stock with database stock and apply authorised corrections" icon={<FactCheckIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Start audit</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} onRowClick={(a) => setSheet(a.id)} defaultSort={{ key: 'auditDate', dir: 'desc' }} searchKeys={['id', 'remarks', (a) => a.location?.name]}
        filters={[{ key: 'status', label: 'Status', options: ['DRAFT', 'COMPLETED', 'CANCELLED'].map((v) => ({ value: v, label: v })) }]}
        columns={[
          { key: 'id', label: 'Audit', mobile: 'title', render: (a) => <Typography variant="body2" fontWeight={600}>Audit #{a.id}<DemoChip show={a.demo} /></Typography> },
          { key: 'auditDate', label: 'Date', render: (a) => date(a.auditDate) },
          { key: 'location', label: 'Location', render: (a) => a.location?.name || 'All locations' },
          { key: 'items', label: 'Batches', align: 'right', render: (a) => a.items?.length },
          { key: 'diffs', label: 'Differences', align: 'right', sortable: false, render: (a) => a.items?.filter((i) => i.difference).length || 0 },
          { key: 'status', label: 'Status', render: (a) => <StatusChip value={a.status} /> },
        ]}
        actions={(a) => <Tooltip title="Open"><IconButton size="small" onClick={() => setSheet(a.id)}><OpenInNewIcon fontSize="small" /></IconButton></Tooltip>}
        empty={{ title: 'No audits yet', message: 'Start an audit to count the stock in one freezer or the whole store.' }} />
      <FormDialog open={open} title="Start stock audit" maxWidth="xs" onClose={() => setOpen(false)} initial={{ auditDate: today() }} submitLabel="Start"
        subtitle="A count sheet is created with every batch that has stock."
        fields={[
          { name: 'auditDate', label: 'Audit date', type: 'date' },
          { name: 'locationId', label: 'Location', type: 'select', options: lk.locationOpts, helper: 'Leave empty to audit all locations' },
          { name: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
        onSubmit={async (v) => { const { data: a } = await api.post('/api/audits', v); success('Audit started'); setOpen(false); reload(); setSheet(a.id); }} />
      <AuditSheet id={sheet} onClose={() => setSheet(null)} onChanged={reload} />
    </>
  );
}
