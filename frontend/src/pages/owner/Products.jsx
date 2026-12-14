import { useRef, useState } from 'react';
import { Box, Button, IconButton, Tooltip, Typography, Dialog, DialogTitle, DialogContent, DialogActions, Alert, List, ListItem, ListItemText } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import BlockIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutline';
import PhotoCameraIcon from '@mui/icons-material/PhotoCameraOutlined';
import UploadFileIcon from '@mui/icons-material/UploadFileOutlined';
import Inventory2Icon from '@mui/icons-material/Inventory2Outlined';
import { PageHeader, StatusChip, DemoChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import ProductImage from '../../components/CategoryArt';
import useApi from '../../hooks/useApi';
import useLookups from '../../hooks/useLookups';
import useConfirm from '../../hooks/useConfirm';
import api, { download, errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';
import { money, number } from '../../utils/format';

export function ImportDialog({ open, onClose, type, title, onDone }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const close = () => { setFile(null); setResult(null); setErr(null); onClose(); };
  const run = async () => {
    setBusy(true); setErr(null);
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await api.post(`/api/import/${type}`, fd);
      setResult(data); onDone && onDone();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Download the Excel template, fill one row per record and upload it. Rows with errors are skipped and listed below.</Typography>
        <Button size="small" variant="outlined" onClick={() => download(`/api/import/template/${type}`, null, `FrostGuard_${type}_template.xlsx`)} sx={{ mb: 2 }}>Download template</Button>
        <Box><Button component="label" variant="outlined" startIcon={<UploadFileIcon />}>{file ? file.name : 'Choose .xlsx file'}<input hidden type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files[0])} /></Button></Box>
        {err && <Alert severity="error" sx={{ mt: 2 }}>{err}</Alert>}
        {result && (
          <Alert severity={result.errors?.length ? 'warning' : 'success'} sx={{ mt: 2 }}>
            Imported {result.imported ?? result.created ?? 0} row(s){result.updated ? `, updated ${result.updated}` : ''}.
            {result.errors?.length > 0 && <List dense>{result.errors.slice(0, 20).map((e, i) => <ListItem key={i} disableGutters><ListItemText primary={typeof e === 'string' ? e : JSON.stringify(e)} /></ListItem>)}</List>}
          </Alert>
        )}
      </DialogContent>
      <DialogActions><Button onClick={close} color="inherit">Close</Button><Button variant="contained" disabled={!file || busy} onClick={run}>Import</Button></DialogActions>
    </Dialog>
  );
}

export default function Products() {
  const { isOwner } = useAuth();
  const { data, loading, error, reload } = useApi('/api/products', null, { initial: [] });
  const lk = useLookups('categories', 'units');
  const brands = useApi('/api/products/brands', null, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const [imp, setImp] = useState(false);
  const fileRef = useRef(); const target = useRef();
  const [confirm, confirmDialog] = useConfirm();
  const { success, error: showErr } = useNotify();

  const toggle = async (p) => {
    try { await api.patch(`/api/products/${p.id}/active`, null, { params: { value: !p.active } }); success(p.active ? 'Product deactivated' : 'Product activated'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  const remove = async (p) => {
    if (!(await confirm({ title: 'Delete product?', message: `${p.name} can be deleted only if it has no batches or transactions. Otherwise deactivate it.`, confirmLabel: 'Delete', color: 'error' }))) return;
    try { await api.delete(`/api/products/${p.id}`); success('Product deleted'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  const pickImage = (p) => { target.current = p; fileRef.current.click(); };
  const upload = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { const fd = new FormData(); fd.append('file', f); await api.post(`/api/products/${target.current.id}/image`, fd); success('Image uploaded'); reload(); } catch (er) { showErr(errorMessage(er)); }
  };

  const fields = [
    { name: 'code', label: 'Product code', required: true, sm: 6, placeholder: 'e.g. VN-001' },
    { name: 'name', label: 'Product name', required: true, sm: 6, placeholder: 'e.g. Veg Nuggets' },
    { name: 'categoryId', label: 'Category', type: 'select', required: true, sm: 6, options: lk.categoryOpts },
    { name: 'brand', label: 'Brand', sm: 6, placeholder: 'e.g. Vadilal' },
    { name: 'unitId', label: 'Unit', type: 'select', required: true, sm: 4, options: lk.unitOpts },
    { name: 'purchasePrice', label: 'Purchase price (₹)', type: 'number', required: true, min: 0, sm: 4 },
    { name: 'sellingPrice', label: 'Selling price (₹)', type: 'number', required: true, min: 0, sm: 4 },
    { name: 'minStock', label: 'Minimum stock', type: 'number', required: true, min: 0, step: 1, sm: 6, helper: 'Low-stock alert below this quantity' },
    { name: 'active', label: 'Active', type: 'switch', sm: 6 },
    { name: 'description', label: 'Description', type: 'textarea' },
  ];
  const save = async (v) => {
    if (dlg.product) await api.put(`/api/products/${dlg.product.id}`, v); else await api.post('/api/products', v);
    success(dlg.product ? 'Product updated' : 'Product added'); setDlg(null); reload(); brands.reload();
  };

  return (
    <>
      <PageHeader title="Products" subtitle="Product catalogue with prices, minimum stock and images" icon={<Inventory2Icon />}
        actions={isOwner && <>
          <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => setImp(true)}>Import Excel</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({})}>Add product</Button>
        </>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['name', 'code', 'brand', (r) => r.category?.name]} searchPlaceholder="Search name or code…"
        filters={[
          { key: 'category', label: 'Category', options: lk.categoryOpts.map((o) => ({ value: o.value, label: o.label })), test: (r, v) => String(r.category?.id) === String(v) },
          { key: 'brand', label: 'Brand', options: (brands.data || []).map((b) => ({ value: b, label: b })) },
          { key: 'active', label: 'Status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] },
        ]}
        columns={[
          { key: 'name', label: 'Product', mobile: 'title', render: (p) => <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}><ProductImage imageUrl={p.imageUrl} imageKey={p.category?.imageKey} size={40} /><Box><Typography variant="body2" fontWeight={600}>{p.name}<DemoChip show={p.demo} /></Typography><Typography variant="caption" color="text.secondary">{p.code}</Typography></Box></Box> },
          { key: 'category', label: 'Category', sort: (p) => p.category?.name, render: (p) => p.category?.name },
          { key: 'brand', label: 'Brand' },
          { key: 'unit', label: 'Unit', sort: (p) => p.unit?.abbreviation, render: (p) => p.unit?.abbreviation },
          ...(isOwner ? [{ key: 'purchasePrice', label: 'Purchase', align: 'right', render: (p) => money(p.purchasePrice) }] : []),
          { key: 'sellingPrice', label: 'Selling', align: 'right', render: (p) => money(p.sellingPrice) },
          { key: 'minStock', label: 'Min stock', align: 'right', render: (p) => number(p.minStock) },
          { key: 'active', label: 'Status', render: (p) => <StatusChip value={p.active ? 'ACTIVE' : 'BLOCKED'} text={p.active ? 'Active' : 'Inactive'} /> },
        ]}
        actions={isOwner ? (p) => (
          <>
            <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ product: p })}><EditIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Upload image"><IconButton size="small" onClick={() => pickImage(p)}><PhotoCameraIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title={p.active ? 'Deactivate' : 'Activate'}><IconButton size="small" onClick={() => toggle(p)}>{p.active ? <BlockIcon fontSize="small" color="warning" /> : <CheckCircleIcon fontSize="small" color="success" />}</IconButton></Tooltip>
            <Tooltip title="Delete"><IconButton size="small" onClick={() => remove(p)}><DeleteIcon fontSize="small" color="error" /></IconButton></Tooltip>
          </>
        ) : undefined}
        empty={{ title: 'No products yet', message: 'Add your first product, or import your catalogue from Excel.', action: isOwner && <Button variant="contained" onClick={() => setDlg({})}>Add product</Button> }} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
      <FormDialog open={!!dlg} title={dlg?.product ? 'Edit product' : 'Add product'} fields={fields} maxWidth="md" onClose={() => setDlg(null)} onSubmit={save}
        initial={dlg?.product ? { ...dlg.product, categoryId: dlg.product.category?.id, unitId: dlg.product.unit?.id } : { active: true, minStock: 0 }}
        validate={(v) => (v.sellingPrice !== '' && v.purchasePrice !== '' && Number(v.sellingPrice) < Number(v.purchasePrice) ? { sellingPrice: 'Selling price is below purchase price' } : {})} />
      <ImportDialog open={imp} onClose={() => setImp(false)} type="products" title="Import products from Excel" onDone={reload} />
      {confirmDialog}
    </>
  );
}
