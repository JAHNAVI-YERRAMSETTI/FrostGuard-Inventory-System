import { useState } from 'react';
import { Box, Typography, Button } from '@mui/material';
import SupportAgentIcon from '@mui/icons-material/SupportAgentOutlined';
import { PageHeader, StatusChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import FormDialog from '../../components/FormDialog';
import useApi from '../../hooks/useApi';
import api from '../../services/api';
import { useNotify } from '../../context/NotifyContext';
import { dateTime } from '../../utils/format';

export default function AdminSupport() {
  const { data, loading, error, reload } = useApi('/api/admin/tickets', null, { initial: [] });
  const [sel, setSel] = useState(null);
  const { success } = useNotify();
  return (
    <>
      <PageHeader title="Technical Support" subtitle="Tickets raised by the Owner and Staff" icon={<SupportAgentIcon />} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} defaultSort={{ key: 'createdAt', dir: 'desc' }}
        filters={[{ key: 'status', label: 'Status', options: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((v) => ({ value: v, label: v })) }]}
        columns={[
          { key: 'subject', label: 'Ticket', mobile: 'title', render: (r) => <Box><Typography fontWeight={600} variant="body2">#{r.id} {r.subject}</Typography><Typography variant="caption" color="text.secondary">{r.description}</Typography></Box> },
          { key: 'raisedBy', label: 'Raised by', sort: (r) => r.raisedBy?.fullName, render: (r) => r.raisedBy?.fullName },
          { key: 'priority', label: 'Priority' },
          { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
          { key: 'createdAt', label: 'Raised', render: (r) => dateTime(r.createdAt) },
        ]}
        actions={(r) => <Button size="small" variant="outlined" onClick={() => setSel(r)}>Respond</Button>}
        empty={{ title: 'No support tickets' }} />
      <FormDialog open={!!sel} title={`Ticket #${sel?.id} – ${sel?.subject || ''}`} subtitle={sel?.description} onClose={() => setSel(null)} initial={sel || {}}
        fields={[
          { name: 'status', label: 'Status', type: 'select', required: true, options: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((v) => ({ value: v, label: v })) },
          { name: 'response', label: 'Response to user', type: 'textarea' },
        ]}
        onSubmit={async (v) => { await api.put(`/api/admin/tickets/${sel.id}`, v); success('Ticket updated'); setSel(null); reload(); }} />
    </>
  );
}
