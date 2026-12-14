import { useEffect, useState } from 'react';
import { Alert, Box, Button, Grid, Switch, TextField, Typography, FormControlLabel, Divider } from '@mui/material';
import TuneIcon from '@mui/icons-material/TuneOutlined';
import { PageHeader, SectionCard, Loading, ErrorState } from '../../components/Common';
import useApi from '../../hooks/useApi';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';

export default function AdminSettings() {
  const { data, loading, error, reload } = useApi('/api/admin/settings');
  const demo = useApi('/api/admin/demo-data');
  const [vals, setVals] = useState({});
  const [err, setErr] = useState(null);
  const { success, error: showErr } = useNotify();
  const [confirm, dialog] = useConfirm();
  useEffect(() => { if (data) setVals(Object.fromEntries(data.system.map((s) => [s.key, s.value]))); }, [data]);
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const save = async () => {
    setErr(null);
    try { await api.put('/api/admin/settings', vals); success('System configuration saved'); reload(); } catch (e) { setErr(errorMessage(e)); }
  };
  const purge = async () => {
    if (!(await confirm({ title: 'Remove all DEMO DATA?', message: 'This permanently deletes every record marked as DEMO DATA (products, batches, supplies, purchases, customers, suppliers, freezers…). Accounts are kept. This cannot be undone.', confirmLabel: 'Remove demo data', color: 'error' }))) return;
    try { const r = await api.delete('/api/admin/demo-data'); success(`Demo data removed (${r.data.products} products, ${r.data.batches} batches)`); demo.reload(); } catch (e) { showErr(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="System Configuration" subtitle="Technical settings (business settings belong to the Owner)" icon={<TuneIcon />} />
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={7}>
          <SectionCard title="Application settings">
            {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
            <Box sx={{ display: 'grid', gap: 2.25 }}>
              {data.system.map((s) => s.key === 'system.maintenanceMode' ? (
                <FormControlLabel key={s.key} control={<Switch checked={vals[s.key] === 'true'} onChange={(e) => setVals({ ...vals, [s.key]: String(e.target.checked) })} />}
                  label={<Box><Typography variant="body2" fontWeight={600}>Maintenance mode</Typography><Typography variant="caption" color="text.secondary">{s.description}</Typography></Box>} />
              ) : (
                <TextField key={s.key} label={s.key.replace('system.', '')} value={vals[s.key] ?? ''} helperText={s.description} onChange={(e) => setVals({ ...vals, [s.key]: e.target.value })} />
              ))}
              <Box><Button variant="contained" onClick={save}>Save configuration</Button></Box>
            </Box>
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={5}>
          <SectionCard title="Maintenance – demo data">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              FrostGuard ships with a small, clearly labelled DEMO DATA set for testing. Remove it before real business use.
            </Typography>
            <Alert severity={demo.data?.present ? 'warning' : 'success'} sx={{ mb: 2 }}>{demo.data?.present ? 'Demo data is present.' : 'No demo data in the database.'}</Alert>
            <Button variant="outlined" color="error" disabled={!demo.data?.present} onClick={purge}>Remove demo data</Button>
          </SectionCard>
          <SectionCard title="Business settings (read-only)" sx={{ mt: 2.5, height: 'auto' }}>
            {data.business.slice(0, 8).map((s) => (
              <Box key={s.key} sx={{ py: .75 }}><Typography variant="caption" color="text.secondary">{s.key}</Typography><Typography variant="body2" sx={{ wordBreak: 'break-word' }}>{s.value}</Typography><Divider sx={{ mt: .75 }} /></Box>
            ))}
          </SectionCard>
        </Grid>
      </Grid>
      {dialog}
    </>
  );
}
