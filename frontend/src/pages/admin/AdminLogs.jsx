import { useState } from 'react';
import { Box, Dialog, DialogContent, DialogTitle, Typography, Button, DialogActions } from '@mui/material';
import BugReportIcon from '@mui/icons-material/BugReportOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader, StatusChip } from '../../components/Common';
import DataTable from '../../components/DataTable';
import useApi from '../../hooks/useApi';
import { dateTime } from '../../utils/format';

export default function AdminLogs() {
  const { data, loading, error, reload } = useApi('/api/admin/logs', null, { initial: [] });
  const [sel, setSel] = useState(null);
  return (
    <>
      <PageHeader title="System Logs" subtitle="Technical errors, warnings and events (latest 500)" icon={<BugReportIcon />} actions={<Button startIcon={<RefreshIcon />} variant="outlined" onClick={reload}>Refresh</Button>} />
      <DataTable loading={loading} error={error} onRetry={reload} rows={data} onRowClick={setSel} searchKeys={['message', 'source', 'level']}
        filters={[{ key: 'level', label: 'Level', options: ['ERROR', 'WARN', 'INFO'].map((v) => ({ value: v, label: v })) }]}
        columns={[
          { key: 'level', label: 'Level', render: (r) => <StatusChip value={r.level} /> },
          { key: 'message', label: 'Message', mobile: 'title', render: (r) => <Typography variant="body2" sx={{ maxWidth: 560 }} noWrap>{r.message}</Typography> },
          { key: 'source', label: 'Source' },
          { key: 'createdAt', label: 'Time', render: (r) => dateTime(r.createdAt) },
        ]} empty={{ title: 'No system logs' }} />
      <Dialog open={!!sel} onClose={() => setSel(null)} maxWidth="md" fullWidth>
        <DialogTitle>{sel?.level} · {sel?.source}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ mb: 1 }}>{sel?.message}</Typography>
          <Typography variant="caption" color="text.secondary">{dateTime(sel?.createdAt)}</Typography>
          {sel?.details && <Box component="pre" sx={{ mt: 2, p: 1.5, bgcolor: '#0d2149', color: '#e8f4f8', borderRadius: 2, fontSize: 12, overflow: 'auto', maxHeight: 400 }}>{sel.details}</Box>}
        </DialogContent>
        <DialogActions><Button onClick={() => setSel(null)}>Close</Button></DialogActions>
      </Dialog>
    </>
  );
}
