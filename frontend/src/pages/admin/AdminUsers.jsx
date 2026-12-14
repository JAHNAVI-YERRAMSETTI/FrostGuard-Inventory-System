import { useState } from 'react';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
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
import { useAuth } from '../../context/AuthContext';
import { dateTime, PERM_LABELS } from '../../utils/format';

const ROLE_OPTS = ['ADMIN', 'OWNER', 'STAFF'].map((v) => ({ value: v, label: v }));
const PERM_OPTS = Object.entries(PERM_LABELS).map(([value, label]) => ({ value, label }));

export default function AdminUsers() {
  const { data, loading, error, reload } = useApi('/api/admin/users', null, { initial: [] });
  const [dlg, setDlg] = useState(null);
  const [confirm, confirmDialog] = useConfirm();
  const { success, error: showErr } = useNotify();
  const { user: me } = useAuth();

  const toggle = async (u) => {
    if (!(await confirm({ title: u.active ? 'Deactivate account?' : 'Activate account?', message: `${u.fullName} (@${u.username}) will ${u.active ? 'lose' : 'regain'} access immediately.`, confirmLabel: u.active ? 'Deactivate' : 'Activate', color: u.active ? 'error' : 'primary' }))) return;
    try { await api.patch(`/api/admin/users/${u.id}/active`, null, { params: { value: !u.active } }); success('Account updated'); reload(); } catch (e) { showErr(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="User Management" subtitle="Create the Owner account, manage all users, roles and access" icon={<GroupIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setDlg({ mode: 'create' })}>New user</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data}
        searchKeys={['fullName', 'username', 'email', 'role']}
        filters={[{ key: 'role', label: 'Role', options: ROLE_OPTS }, { key: 'active', label: 'Status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }]}
        columns={[
          { key: 'fullName', label: 'Name', mobile: 'title', render: (u) => <Box><Typography fontWeight={600} variant="body2">{u.fullName}<DemoChip show={u.demo} /></Typography><Typography variant="caption" color="text.secondary">@{u.username}{u.protectedAccount ? ' · protected' : ''}</Typography></Box> },
          { key: 'role', label: 'Role', render: (u) => <StatusChip value={u.role} variant="outlined" /> },
          { key: 'email', label: 'Email' },
          { key: 'active', label: 'Status', render: (u) => <StatusChip value={u.active ? 'ACTIVE' : 'BLOCKED'} text={u.active ? 'Active' : 'Inactive'} /> },
          { key: 'lastLoginAt', label: 'Last login', render: (u) => dateTime(u.lastLoginAt) },
        ]}
        actions={(u) => (
          <>
            <Tooltip title="Edit"><IconButton size="small" onClick={() => setDlg({ mode: 'edit', user: u })}><EditIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Reset password"><span><IconButton size="small" disabled={u.protectedAccount && u.id !== me.id} onClick={() => setDlg({ mode: 'reset', user: u })}><LockResetIcon fontSize="small" /></IconButton></span></Tooltip>
            <Tooltip title={u.active ? 'Deactivate' : 'Activate'}><span><IconButton size="small" disabled={u.id === me.id || u.protectedAccount} onClick={() => toggle(u)}>{u.active ? <BlockIcon fontSize="small" color="error" /> : <CheckCircleIcon fontSize="small" color="success" />}</IconButton></span></Tooltip>
          </>
        )} />
      <FormDialog open={dlg?.mode === 'create'} title="Create user account" subtitle="Use this to create the initial Owner account. The user must change the password at first login." onClose={() => setDlg(null)} submitLabel="Create account"
        fields={[
          { name: 'fullName', label: 'Full name', required: true, sm: 6 },
          { name: 'username', label: 'Username', required: true, sm: 6, placeholder: 'e.g. meenakshi', pattern: /^[A-Za-z0-9._-]{3,60}$/, patternMessage: '3-60 letters, numbers, dot, dash or underscore' },
          { name: 'role', label: 'Role', type: 'select', required: true, options: ROLE_OPTS, default: 'OWNER', sm: 6 },
          { name: 'password', label: 'Temporary password', type: 'password', required: true, sm: 6, helper: 'Min 8 chars, letter + number' },
          { name: 'email', label: 'Email', type: 'email', sm: 6 },
          { name: 'phone', label: 'Phone', sm: 6 },
          { name: 'permissions', label: 'Staff permissions', type: 'checkboxes', options: PERM_OPTS, hidden: (v) => v.role !== 'STAFF' },
        ]}
        onSubmit={async (v) => { await api.post('/api/admin/users', v); success('Account created'); setDlg(null); reload(); }} />
      <FormDialog open={dlg?.mode === 'edit'} title="Edit user" onClose={() => setDlg(null)} initial={dlg?.user ? { ...dlg.user, permissions: dlg.user.permissions || [] } : {}}
        fields={[
          { name: 'fullName', label: 'Full name', required: true, sm: 6 },
          { name: 'role', label: 'Role', type: 'select', required: true, options: ROLE_OPTS, sm: 6, disabled: dlg?.user?.id === me.id },
          { name: 'email', label: 'Email', type: 'email', sm: 6 },
          { name: 'phone', label: 'Phone', sm: 6 },
          { name: 'permissions', label: 'Staff permissions', type: 'checkboxes', options: PERM_OPTS, hidden: (v) => v.role !== 'STAFF' },
        ]}
        onSubmit={async (v) => { await api.put(`/api/admin/users/${dlg.user.id}`, v); success('User updated'); setDlg(null); reload(); }} />
      <FormDialog open={dlg?.mode === 'reset'} title={`Reset password – ${dlg?.user?.fullName || ''}`} subtitle="The user will be asked to change it at next login." onClose={() => setDlg(null)} submitLabel="Reset password" maxWidth="xs"
        fields={[{ name: 'newPassword', label: 'New temporary password', type: 'password', required: true }]}
        onSubmit={async (v) => { await api.post(`/api/admin/users/${dlg.user.id}/reset-password`, v); success('Password reset'); setDlg(null); }} />
      {confirmDialog}
    </>
  );
}
