import { useState } from 'react';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import CategoryIcon from '@mui/icons-material/CategoryOutlined';
import { PageHeader, StatusChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import { CategoryArt } from '../../components/CategoryArt';
import useApi from '../../hooks/useApi';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { IMAGE_KEYS } from '../../utils/format';

export default function Categories() {
  const { data, loading, error, reload } = useApi('/api/categories', null, { initial: [] });
  const products = useApi('/api/products', null, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const [confirm, confirmDialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const count = (id) => (products.data || []).filter((p) => p.category?.id === id).length;

  const remove = async (c) => {
    if (!(await confirm({ title: 'Delete category?', message: `${c.name} can be deleted only when no product uses it. Otherwise deactivate it.`, confirmLabel: 'Delete', color: 'error' }))) return;
    try { await api.delete(`/api/categories/${c.id}`); success('Category deleted'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  const save = async (v) => {
    if (dlg.cat) await api.put(`/api/categories/${dlg.cat.id}`, v); else await api.post('/api/categories', v);
    success('Category saved'); setDlg(null); reload();
  };
  return (
    <>
      <PageHeader title="Categories" subtitle="Add as many product categories as your business needs" icon={<CategoryIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({})}>Add category</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['name', 'description']}
        columns={[
          { key: 'name', label: 'Category', mobile: 'title', render: (c) => <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}><CategoryArt imageKey={c.imageKey} size={40} rounded={8} /><Typography variant="body2" fontWeight={600}>{c.name}</Typography></Box> },
          { key: 'description', label: 'Description', wide: true },
          { key: 'products', label: 'Products', align: 'right', sort: (c) => count(c.id), render: (c) => count(c.id) },
          { key: 'active', label: 'Status', render: (c) => <StatusChip value={c.active ? 'ACTIVE' : 'BLOCKED'} text={c.active ? 'Active' : 'Inactive'} /> },
        ]}
        actions={(c) => <>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ cat: c })}><EditIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => remove(c)}><DeleteIcon fontSize="small" color="error" /></IconButton></Tooltip>
        </>}
        empty={{ title: 'No categories yet', message: 'Create categories such as Ice Cream or Frozen Snacks before adding products.' }} />
      <FormDialog open={!!dlg} title={dlg?.cat ? 'Edit category' : 'Add category'} onClose={() => setDlg(null)} onSubmit={save}
        initial={dlg?.cat || { active: true, imageKey: 'other' }}
        fields={[
          { name: 'name', label: 'Category name', required: true },
          { name: 'imageKey', label: 'Fallback picture', type: 'select', options: IMAGE_KEYS.map(([value, label]) => ({ value, label })), helper: 'Shown for products without an uploaded photo' },
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'active', label: 'Active', type: 'switch' },
        ]} />
      {confirmDialog}
    </>
  );
}
