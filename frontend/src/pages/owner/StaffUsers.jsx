import { useState } from 'react';
import { Alert, Box, Button, IconButton, Tooltip, Typography, Chip } from '@mui/material';
import HowToRegIcon from '@mui/icons-material/HowToRegOutlined';
import PersonRemoveIcon from '@mui/icons-material/PersonRemoveOutlined';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import KeyIcon from '@mui/icons-material/VpnKeyOutlined';
import LockResetIcon from '@mui/icons-material/LockResetOutlined';
import BlockIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutline';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import { PageHeader, StatusChip, DemoChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import useConfirm from '../../hooks/useConfirm';
import api, { errorMessage } from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { dateTime, PERM_LABELS } from '../../utils/format';

const PERM_OPTS = Object.entries(PERM_LABELS).map(([value, label]) => ({ value, label }));
const DEFAULTS = ['PRODUCT_VIEW', 'STOCK_VIEW', 'BATCH_VIEW', 'EXPIRY_VIEW', 'STOCK_OUT', 'MOVEMENT_VIEW', 'WASTAGE_REPORT', 'RETURN_RECORD', 'CUSTOMER_VIEW', 'STORAGE_VIEW', 'TEMPERATURE_RECORD'];

export default function StaffUsers() {
  const { data, loading, error, reload } = useApi('/api/staff', null, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const [confirm, dialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const toggle = async (u) => {
    if (!(await confirm({ title: u.active ? 'Deactivate staff account?' : 'Activate staff account?', message: `${u.fullName} will ${u.active ? 'lose' : 'regain'} access immediately.`, confirmLabel: u.active ? 'Deactivate' : 'Activate', color: u.active ? 'error' : 'primary' }))) return;
    try { await api.patch(`/api/staff/${u.id}/active`, null, { params: { value: !u.active } }); success('Account updated'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  const reject = async (u) => {
    if (!(await confirm({ title: 'Reject this sign-up?', message: `${u.fullName} (@${u.username}) will not get access and the request is removed.`, confirmLabel: 'Reject', color: 'error' }))) return;
    try { await api.delete(`/api/staff/${u.id}/reject`); success('Sign-up rejected'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };
  const pending = (data || []).filter((u) => u.pendingApproval);
  return (
    <>
      <PageHeader title="Staff Accounts" subtitle="Create staff logins and choose exactly what each person can do" icon={<GroupIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({ mode: 'create' })}>Add staff</Button>} />
      {pending.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {pending.length} staff sign-up{pending.length > 1 ? 's are' : ' is'} waiting for your approval: {pending.map((u) => u.fullName).join(', ')}. Use the approve (person ✓) button on the row and choose what they can do.
        </Alert>
      )}
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} searchKeys={['fullName', 'username', 'email', 'phone']}
        filters={[{ key: 'active', label: 'Status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }]}
        columns={[
          { key: 'fullName', label: 'Name', mobile: 'title', render: (u) => <Box><Typography variant="body2" fontWeight={600}>{u.fullName}<DemoChip show={u.demo} /></Typography><Typography variant="caption" color="text.secondary">@{u.username}</Typography></Box> },
          { key: 'phone', label: 'Phone' },
          { key: 'permissions', label: 'Permissions', wide: true, sortable: false, render: (u) => <Box sx={{ display: 'flex', gap: .5, flexWrap: 'wrap', maxWidth: 420 }}>{(u.permissions || []).map((p) => <Chip key={p} size="small" variant="outlined" label={PERM_LABELS[p] || p} sx={{ height: 22, fontSize: 11 }} />)}</Box> },
          { key: 'active', label: 'Status', render: (u) => (u.pendingApproval ? <Chip size="small" color="warning" label="Waiting for approval" /> : <StatusChip value={u.active ? 'ACTIVE' : 'BLOCKED'} text={u.active ? 'Active' : 'Inactive'} />) },
          { key: 'lastLoginAt', label: 'Last login', render: (u) => dateTime(u.lastLoginAt) },
        ]}
        actions={(u) => (u.pendingApproval ? <>
          <Tooltip title="Approve"><IconButton size="small" aria-label="Approve" onClick={() => setDlg({ mode: 'approve', user: u })}><HowToRegIcon fontSize="small" color="success" /></IconButton></Tooltip>
          <Tooltip title="Reject"><IconButton size="small" aria-label="Reject" onClick={() => reject(u)}><PersonRemoveIcon fontSize="small" color="error" /></IconButton></Tooltip>
        </> : <>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ mode: 'edit', user: u })}><EditIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Permissions"><IconButton size="small" onClick={() => setDlg({ mode: 'perms', user: u })}><KeyIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Reset password"><IconButton size="small" onClick={() => setDlg({ mode: 'reset', user: u })}><LockResetIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title={u.active ? 'Deactivate' : 'Activate'}><IconButton size="small" onClick={() => toggle(u)}>{u.active ? <BlockIcon fontSize="small" color="error" /> : <CheckCircleIcon fontSize="small" color="success" />}</IconButton></Tooltip>
        </>)}
        empty={{ title: 'No staff accounts yet', message: 'Add your employees so they can record supplies, stock-in and wastage.' }} />
      <FormDialog open={dlg?.mode === 'create'} title="Add staff account" maxWidth="md" onClose={() => setDlg(null)} submitLabel="Create account" initial={{ permissions: DEFAULTS }}
        subtitle="The staff member must change this temporary password at first login."
        fields={[
          { name: 'fullName', label: 'Full name', required: true, sm: 6 },
          { name: 'username', label: 'Username', required: true, sm: 6, pattern: /^[A-Za-z0-9._-]{3,60}$/, patternMessage: '3-60 letters, numbers, dot, dash or underscore' },
          { name: 'password', label: 'Temporary password', type: 'password', required: true, sm: 6, helper: 'At least 8 characters with a letter and a number' },
          { name: 'phone', label: 'Phone', sm: 6 },
          { name: 'email', label: 'Email', type: 'email', sm: 6 },
          { name: 'permissions', label: 'Permissions', type: 'checkboxes', options: PERM_OPTS },
        ]}
        onSubmit={async (v) => { await api.post('/api/staff', { ...v, role: 'STAFF' }); success('Staff account created'); setDlg(null); reload(); }} />
      <FormDialog open={dlg?.mode === 'edit'} title="Edit staff" onClose={() => setDlg(null)} initial={dlg?.user || {}}
        fields={[{ name: 'fullName', label: 'Full name', required: true }, { name: 'phone', label: 'Phone', sm: 6 }, { name: 'email', label: 'Email', type: 'email', sm: 6 }]}
        onSubmit={async (v) => { await api.put(`/api/staff/${dlg.user.id}`, { ...v, role: 'STAFF', permissions: dlg.user.permissions }); success('Saved'); setDlg(null); reload(); }} />
      <FormDialog open={dlg?.mode === 'perms'} title={`Permissions – ${dlg?.user?.fullName || ''}`} maxWidth="md" onClose={() => setDlg(null)} initial={{ permissions: dlg?.user?.permissions || [] }}
        subtitle="Staff can never delete products or batches, change prices, see profit & loss or manage users, whatever is ticked here."
        fields={[{ name: 'permissions', label: 'Allowed actions', type: 'checkboxes', options: PERM_OPTS }]}
        onSubmit={async (v) => { await api.put(`/api/staff/${dlg.user.id}/permissions`, v); success('Permissions updated'); setDlg(null); reload(); }} />
      <FormDialog open={dlg?.mode === 'reset'} title={`Reset password – ${dlg?.user?.fullName || ''}`} maxWidth="xs" onClose={() => setDlg(null)} submitLabel="Reset"
        fields={[{ name: 'newPassword', label: 'New temporary password', type: 'password', required: true }]}
        onSubmit={async (v) => { await api.post(`/api/staff/${dlg.user.id}/reset-password`, v); success('Password reset'); setDlg(null); }} />
      <FormDialog open={dlg?.mode === 'approve'} title={`Approve ${dlg?.user?.fullName || ''}`} maxWidth="md" onClose={() => setDlg(null)} submitLabel="Approve & give access"
        initial={{ permissions: DEFAULTS }}
        subtitle={`@${dlg?.user?.username || ''} signed up as Staff${dlg?.user?.phone ? ` · ${dlg.user.phone}` : ''}. Choose what they can do; they can sign in right after.`}
        fields={[{ name: 'permissions', label: 'Allowed actions', type: 'checkboxes', options: PERM_OPTS }]}
        onSubmit={async (v) => { await api.post(`/api/staff/${dlg.user.id}/approve`, v); success('Staff approved – they can sign in now'); setDlg(null); reload(); }} />
      {dialog}
    </>
  );
}
