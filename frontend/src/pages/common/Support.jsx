import { useState } from 'react';
import { Button, Typography, Box } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SupportAgentIcon from '@mui/icons-material/SupportAgentOutlined';
import { PageHeader, StatusChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import api from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { dateTime } from '../../utils/format';

export default function Support() {
  const { data, loading, error, reload } = useApi('/api/support', null, { initial: [] });
  const [open, setOpen] = useState(false);
  const { success } = useNotify();
  return (
    <>
      <PageHeader title="Help & Support" subtitle="Report a technical problem to the FrostGuard administrator" icon={<SupportAgentIcon />}
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>New ticket</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} defaultSort={{ key: 'createdAt', dir: 'desc' }}
        columns={[
          { key: 'subject', label: 'Subject', mobile: 'title', render: (r) => <Box><Typography fontWeight={600} variant="body2">#{r.id} {r.subject}</Typography><Typography variant="caption" color="text.secondary">{r.description}</Typography></Box> },
          { key: 'priority', label: 'Priority', render: (r) => <StatusChip value={r.priority === 'HIGH' ? 'HIGH' : r.priority === 'LOW' ? 'LOW' : 'MEDIUM'} text={r.priority} /> },
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
          { key: 'response', label: 'Admin response', wide: true, render: (r) => r.response || <Typography variant="caption" color="text.secondary">Awaiting response</Typography> },
          { key: 'createdAt', label: 'Raised', render: (r) => dateTime(r.createdAt) },
        ]} empty={{ title: 'No tickets', message: 'If something is not working, raise a ticket and the administrator will respond here.' }} />
      <FormDialog open={open} title="Raise a support ticket" onClose={() => setOpen(false)} submitLabel="Submit ticket"
        fields={[
          { name: 'subject', label: 'Subject', required: true, placeholder: 'e.g. Report download fails' },
          { name: 'priority', label: 'Priority', type: 'select', required: true, default: 'MEDIUM', options: ['LOW', 'MEDIUM', 'HIGH'].map((v) => ({ value: v, label: v })) },
          { name: 'description', label: 'Describe the problem', type: 'textarea', required: true, placeholder: 'What were you doing and what happened?' },
        ]}
        onSubmit={async (v) => { await api.post('/api/support', v); success('Ticket submitted'); setOpen(false); reload(); }} />
    </>
  );
}
