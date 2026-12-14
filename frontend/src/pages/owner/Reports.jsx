import { useState } from 'react';
import { Alert, Box, Button, Card, CardActionArea, CardContent, Chip, CircularProgress, Grid, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdfOutlined';
import GridOnIcon from '@mui/icons-material/GridOnOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import { PageHeader, SectionCard, Loading, ErrorState } from '../../components/Common';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import api, { download, errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import { dateTime, daysAgo, today } from '../../utils/format';

export default function Reports() {
  const { isOwner, can } = useAuth();
  const { data: defs, loading, error, reload } = useApi('/api/reports', null, { initial: [] });
  const lk = useLookups('products', 'categories', ...(isOwner || can('SUPPLIER_VIEW') ? ['suppliers'] : []), ...(isOwner || can('CUSTOMER_VIEW') ? ['customers'] : []), ...(isOwner || can('STORAGE_VIEW') ? ['locations'] : []));
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ from: daysAgo(30), to: today(), productId: '', categoryId: '', supplierId: '', customerId: '', locationId: '' });
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState(null);
  const { error: showErr } = useNotify();
  const def = defs.find((d) => d.key === sel);
  const params = () => {
    const p = {};
    Object.entries(f).forEach(([k, v]) => { if (v !== '' && (def?.dateRange || !['from', 'to'].includes(k))) p[k] = v; });
    return p;
  };
  const run = async (format) => {
    setBusy(format); setErr(null);
    try {
      if (format === 'json') { const { data } = await api.get(`/api/reports/${sel}`, { params: params() }); setPreview(data); }
      else await download(`/api/reports/${sel}`, { ...params(), format }, `FrostGuard_${sel}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
    } catch (e) { const m = errorMessage(e, 'Could not generate the report.'); setErr(m); showErr(m); } finally { setBusy(''); }
  };
  const sf = (k, lbl, opts) => (
    <TextField select size="small" label={lbl} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} sx={{ minWidth: 170, flex: '1 1 170px' }}>
      <MenuItem value="">All</MenuItem>{opts.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
    </TextField>
  );
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Reports & Exports" subtitle="Download PDF and Excel reports with business name, generation date and selected filters" icon={<DescriptionIcon />} />
      <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
        {defs.map((d) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={d.key}>
            <Card sx={{ height: '100%', borderColor: sel === d.key ? 'secondary.main' : undefined, borderWidth: sel === d.key ? 2 : undefined, borderStyle: 'solid' }}>
              <CardActionArea sx={{ height: '100%' }} onClick={() => { setSel(d.key); setPreview(null); setErr(null); }}>
                <CardContent>
                  <Typography variant="subtitle2" fontWeight={700}>{d.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{d.description}</Typography>
                  <Box sx={{ mt: .75, display: 'flex', gap: .5 }}>{d.dateRange && <Chip size="small" label="Date range" variant="outlined" />}{d.ownerOnly && <Chip size="small" label="Owner only" variant="outlined" color="warning" />}</Box>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
      {def && (
        <SectionCard title={def.title} subtitle="Choose filters, then preview or download">
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
            {def.dateRange && <>
              <TextField type="date" size="small" label="From" InputLabelProps={{ shrink: true }} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} sx={{ width: 165 }} />
              <TextField type="date" size="small" label="To" InputLabelProps={{ shrink: true }} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} sx={{ width: 165 }} />
            </>}
            {sf('productId', 'Product', lk.productOpts)}
            {sf('categoryId', 'Category', lk.categoryOpts)}
            {lk.suppliers.length > 0 && sf('supplierId', 'Supplier', lk.supplierOpts)}
            {lk.customers.length > 0 && sf('customerId', 'Customer', lk.customerOpts)}
            {lk.locations.length > 0 && sf('locationId', 'Location', lk.locationOpts)}
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="outlined" startIcon={busy === 'json' ? <CircularProgress size={16} /> : <VisibilityIcon />} disabled={!!busy} onClick={() => run('json')}>Preview</Button>
            <Button variant="contained" color="error" startIcon={busy === 'pdf' ? <CircularProgress size={16} color="inherit" /> : <PictureAsPdfIcon />} disabled={!!busy} onClick={() => run('pdf')}>Download PDF</Button>
            <Button variant="contained" color="success" startIcon={busy === 'xlsx' ? <CircularProgress size={16} color="inherit" /> : <GridOnIcon />} disabled={!!busy} onClick={() => run('xlsx')}>Download Excel</Button>
          </Box>
          {err && <Alert severity="error" sx={{ mt: 2 }}>{err}</Alert>}
          {preview && (
            <Box sx={{ mt: 2.5 }}>
              <Typography variant="subtitle2">{preview.businessName} – {preview.title}</Typography>
              <Typography variant="caption" color="text.secondary">Generated {dateTime(preview.generatedAt)} by {preview.generatedBy} · {Object.entries(preview.filters || {}).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'No filters'}</Typography>
              {preview.summary?.length > 0 && <Alert severity="info" sx={{ my: 1.5 }}>{preview.summary.join(' · ')}</Alert>}
              <Box sx={{ overflowX: 'auto', maxHeight: 480, mt: 1 }}>
                <Table size="small" stickyHeader>
                  <TableHead><TableRow>{preview.columns.map((c) => <TableCell key={c} sx={{ whiteSpace: 'nowrap' }}>{c}</TableCell>)}</TableRow></TableHead>
                  <TableBody>{preview.rows.slice(0, 200).map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j}>{c === null || c === undefined ? '—' : String(c)}</TableCell>)}</TableRow>)}</TableBody>
                </Table>
              </Box>
              <Typography variant="caption" color="text.secondary">{preview.rows.length} row(s){preview.rows.length > 200 ? ' – showing the first 200, download for all' : ''}</Typography>
            </Box>
          )}
        </SectionCard>
      )}
    </>
  );
}
