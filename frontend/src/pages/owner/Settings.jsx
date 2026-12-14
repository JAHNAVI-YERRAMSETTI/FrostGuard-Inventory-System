import { useEffect, useState } from 'react';
import { Alert, Box, Button, FormControlLabel, Grid, Switch, TextField, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import { useNavigate } from 'react-router-dom';
import { PageHeader, SectionCard, Loading, ErrorState } from '../../components/Common';
import useApi from '../../hooks/useApi';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useBusiness } from '../../context/BusinessContext';

const PROFILE = [['business.name', 'Business name'], ['business.type', 'Business type'], ['business.association', 'Business association'], ['business.address', 'Address', true],
  ['business.phone', 'Phone'], ['business.email', 'Email'], ['business.tagline', 'Tagline'], ['business.about', 'About text (landing page)', true]];

export function BusinessProfileForm({ onSaved, compact }) {
  const { data, loading, error, reload } = useApi('/api/settings/business', null, { initial: [] });
  const { reload: reloadBiz } = useBusiness();
  const [vals, setVals] = useState({});
  const [err, setErr] = useState(null);
  const { success } = useNotify();
  useEffect(() => { setVals(Object.fromEntries((data || []).map((s) => [s.key, s.value ?? '']))); }, [data]);
  if (loading) return <Loading minHeight={120} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const save = async () => {
    setErr(null);
    const keys = compact ? PROFILE.map(([k]) => k) : Object.keys(vals);
    try { await api.put('/api/settings/business', Object.fromEntries(keys.map((k) => [k, vals[k] ?? '']))); success('Settings saved'); reloadBiz(); reload(); onSaved && onSaved(); } catch (e) { setErr(errorMessage(e)); }
  };
  return (
    <Box>
      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
      <Grid container spacing={2}>
        {PROFILE.map(([k, l, multi]) => <Grid item xs={12} sm={multi ? 12 : 6} key={k}><TextField label={l} value={vals[k] ?? ''} multiline={!!multi} minRows={multi ? 2 : undefined} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} /></Grid>)}
      </Grid>
      {!compact && <>
        <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>Expiry, risk and alerts</Typography>
        <Grid container spacing={2}>
          {(data || []).filter((s) => !s.key.startsWith('business.')).map((s) => (vals[s.key] === 'true' || vals[s.key] === 'false') ? (
            <Grid item xs={12} sm={6} key={s.key}><FormControlLabel control={<Switch checked={vals[s.key] === 'true'} onChange={(e) => setVals({ ...vals, [s.key]: String(e.target.checked) })} />}
              label={<Box><Typography variant="body2" fontWeight={600}>{s.key}</Typography><Typography variant="caption" color="text.secondary">{s.description}</Typography></Box>} /></Grid>
          ) : (
            <Grid item xs={12} sm={6} key={s.key}><TextField label={s.key} value={vals[s.key] ?? ''} helperText={s.description} onChange={(e) => setVals({ ...vals, [s.key]: e.target.value })} /></Grid>
          ))}
        </Grid>
      </>}
      <Button variant="contained" sx={{ mt: 2.5 }} onClick={save}>Save</Button>
    </Box>
  );
}

export default function Settings() {
  const demo = useApi('/api/settings/demo-data');
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const nav = useNavigate();
  const purge = async () => {
    if (!(await confirm({ title: 'Remove all DEMO DATA?', message: 'Every record marked DEMO (sample products, batches, supplies, customers, suppliers, freezers) is deleted permanently. Your own records and accounts are kept.', confirmLabel: 'Remove demo data', color: 'error' }))) return;
    try { await api.delete('/api/settings/demo-data'); success('Demo data removed'); demo.reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  return (
    <>
      <PageHeader title="Business Settings" subtitle="Business profile shown on the landing page and reports, alert rules and data maintenance" icon={<SettingsIcon />} />
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}><SectionCard title="Business profile & rules"><BusinessProfileForm /></SectionCard></Grid>
        <Grid item xs={12} lg={4}>
          <SectionCard title="Demo data" sx={{ height: 'auto', mb: 2.5 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Sample records are labelled DEMO. Remove them before starting real business use.</Typography>
            <Alert severity={demo.data?.present ? 'warning' : 'success'} sx={{ mb: 2 }}>{demo.data?.present ? 'Demo data is present.' : 'No demo data in the database.'}</Alert>
            <Button variant="outlined" color="error" disabled={!demo.data?.present} onClick={purge}>Remove demo data</Button>
          </SectionCard>
          <SectionCard title="Setup & account" sx={{ height: 'auto' }}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button variant="outlined" onClick={() => nav('/app/setup')}>Open setup wizard</Button>
              <Button variant="outlined" onClick={() => nav('/app/profile')}>Change password</Button>
            </Box>
          </SectionCard>
        </Grid>
      </Grid>
      {dialog}
    </>
  );
}
