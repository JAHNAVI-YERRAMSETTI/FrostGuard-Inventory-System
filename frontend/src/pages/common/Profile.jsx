import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Alert, Box, Button, Chip, Grid, TextField, Typography, CircularProgress } from '@mui/material';
import PersonIcon from '@mui/icons-material/PersonOutline';
import { PageHeader, SectionCard, KeyValue } from '../../components/Common';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import api, { errorMessage } from '../../services/api';
import { dateTime, PERM_LABELS } from '../../utils/format';

export default function Profile() {
  const { user, refreshUser, isStaff } = useAuth();
  const { success } = useNotify();
  const loc = useLocation();
  const [p, setP] = useState({ fullName: user.fullName, email: user.email || '', phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState('');

  const saveProfile = async () => {
    if (!p.fullName.trim()) return setErr({ p: 'Full name is required' });
    setBusy('p'); setErr({});
    try { await api.put('/api/auth/profile', p); await refreshUser(); success('Profile updated'); }
    catch (e) { setErr({ p: errorMessage(e) }); } finally { setBusy(''); }
  };
  const changePw = async () => {
    if (!pw.currentPassword || !pw.newPassword) return setErr({ pw: 'Enter your current and new password' });
    if (pw.newPassword.length < 8 || !/[A-Za-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) return setErr({ pw: 'New password must have at least 8 characters including a letter and a number' });
    if (pw.newPassword !== pw.confirm) return setErr({ pw: 'New passwords do not match' });
    setBusy('pw'); setErr({});
    try { await api.post('/api/auth/change-password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword }); await refreshUser(); setPw({ currentPassword: '', newPassword: '', confirm: '' }); success('Password changed successfully'); }
    catch (e) { setErr({ pw: errorMessage(e) }); } finally { setBusy(''); }
  };

  return (
    <>
      <PageHeader title="Profile & Settings" subtitle="Your account details and password" icon={<PersonIcon />} />
      {(loc.state?.forced || user.mustChangePassword) && <Alert severity="warning" sx={{ mb: 2 }}>Please set a new secure password before continuing.</Alert>}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <SectionCard title="Account">
            <KeyValue items={[['Username', '@' + user.username], ['Role', user.role], ['Last login', dateTime(user.lastLoginAt)], ['Account created', dateTime(user.createdAt)]]} />
            <Box sx={{ mt: 2.5, display: 'grid', gap: 2 }}>
              {err.p && <Alert severity="error">{err.p}</Alert>}
              <TextField label="Full name *" value={p.fullName} onChange={(e) => setP({ ...p, fullName: e.target.value })} />
              <TextField label="Email" type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} placeholder="name@example.com" />
              <TextField label="Phone" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} placeholder="98xxxxxxxx" />
              <Box><Button variant="contained" onClick={saveProfile} disabled={busy === 'p'} startIcon={busy === 'p' && <CircularProgress size={16} color="inherit" />}>Save profile</Button></Box>
            </Box>
          </SectionCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <SectionCard title="Change password" subtitle="At least 8 characters with a letter and a number">
            <Box sx={{ display: 'grid', gap: 2 }}>
              {err.pw && <Alert severity="error">{err.pw}</Alert>}
              <TextField label="Current password *" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" />
              <TextField label="New password *" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" />
              <TextField label="Confirm new password *" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
              <Box><Button variant="contained" color="secondary" onClick={changePw} disabled={busy === 'pw'} startIcon={busy === 'pw' && <CircularProgress size={16} color="inherit" />}>Change password</Button></Box>
            </Box>
          </SectionCard>
          {isStaff && (
            <SectionCard title="My permissions" subtitle="Configured by the Owner" sx={{ mt: 2.5, height: 'auto' }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {user.permissions.length ? user.permissions.map((x) => <Chip key={x} label={PERM_LABELS[x] || x} size="small" color="secondary" variant="outlined" />) : <Typography variant="body2" color="text.secondary">No permissions assigned yet.</Typography>}
              </Box>
            </SectionCard>
          )}
        </Grid>
      </Grid>
    </>
  );
}
