import { useNavigate } from 'react-router-dom';
import { Box, Button, Card, Divider, Stack, Typography, Chip } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/NotificationsNoneOutlined';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader, Loading, ErrorState, EmptyState, StatusChip } from './Common';
import useApi from '../hooks/useApi';
import api from '../services/api';
import { dateTime, label } from '../utils/format';
import { useState } from 'react';

export default function NotificationList({ base, title = 'Notifications', refreshParam }) {
  const [params, setParams] = useState(refreshParam ? { refresh: true } : null);
  const { data, loading, error, reload } = useApi(base, params);
  const [filter, setFilter] = useState('ALL');
  const nav = useNavigate();
  const items = (data?.items || []).filter((n) => filter === 'ALL' || (filter === 'UNREAD' ? !n.read : n.type === filter));
  const types = [...new Set((data?.items || []).map((n) => n.type))];

  const open = async (n) => {
    if (!n.read) await api.post(`${base}/${n.id}/read`).catch(() => {});
    if (n.link) nav(n.link); else reload();
  };
  const readAll = async () => { await api.post(`${base}/read-all`); reload(); };

  return (
    <>
      <PageHeader title={title} subtitle={data ? `${data.unread} unread` : 'Alerts generated from live stock, expiry and temperature data'} icon={<NotificationsIcon />}
        actions={<>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => (refreshParam ? setParams({ refresh: true, t: Date.now() }) : reload())}>Refresh</Button>
          <Button variant="contained" startIcon={<DoneAllIcon />} onClick={readAll} disabled={!data?.unread}>Mark all read</Button>
        </>} />
      <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1, '& > *': { ml: '0 !important' } }}>
        {['ALL', 'UNREAD', ...types].map((t) => <Chip key={t} label={label(t)} onClick={() => setFilter(t)} color={filter === t ? 'secondary' : 'default'} variant={filter === t ? 'filled' : 'outlined'} />)}
      </Stack>
      <Card>
        {loading ? <Loading /> : error ? <Box sx={{ p: 2 }}><ErrorState message={error} onRetry={reload} /></Box> : items.length === 0 ? (
          <EmptyState title="You're all caught up" message="New expiry, low-stock, wastage and temperature alerts will appear here." />
        ) : (
          <Stack divider={<Divider />}>
            {items.map((n) => (
              <Box key={n.id} onClick={() => open(n)} sx={{ p: 2, display: 'flex', gap: 1.5, cursor: 'pointer', bgcolor: n.read ? 'transparent' : 'rgba(20,163,163,.06)', '&:hover': { bgcolor: 'action.hover' } }}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: n.read ? 'transparent' : 'secondary.main', mt: 1, flexShrink: 0 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography fontWeight={n.read ? 500 : 700} variant="body2">{n.title}</Typography>
                    <StatusChip value={n.severity} />
                    <Chip size="small" variant="outlined" label={label(n.type)} sx={{ height: 22 }} />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{n.message}</Typography>
                  <Typography variant="caption" color="text.secondary">{dateTime(n.createdAt)}</Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        )}
      </Card>
    </>
  );
}
