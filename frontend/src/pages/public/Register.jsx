import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link as RouterLink } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, Checkbox, CircularProgress, FormControlLabel, Grid, IconButton, InputAdornment,
  Link, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Logo from '../../components/Logo';
import { useAuth, homeFor } from '../../context/AuthContext';
import api, { errorMessage, fieldErrors, tokenStore } from '../../services/api';
import { colors } from '../../utils/theme';
import hero from '../../assets/images/freezer-storage.jpg';

const empty = { fullName: '', username: '', email: '', phone: '', password: '', confirm: '' };

/**
 * Self-registration.
 * Owner: the first real Owner registers the business once (signs in straight away).
 * Staff: request an account; it stays locked until the Owner approves it and picks permissions.
 */
export default function Register() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [status, setStatus] = useState(null);
  const [role, setRole] = useState(params.get('role') === 'owner' ? 'OWNER' : params.get('role') === 'staff' ? 'STAFF' : null);
  const [form, setForm] = useState(empty);
  const [removeDemo, setRemoveDemo] = useState(true);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    api.get('/api/auth/registration-status').then(({ data }) => {
      setStatus(data);
      setRole((r) => r || (data.ownerRegistered ? 'STAFF' : 'OWNER'));
    }).catch(() => setStatus({ ownerRegistered: false, demoDataPresent: false }));
  }, []);

  const ownerClosed = status?.ownerRegistered;
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!/^[A-Za-z0-9._-]{3,60}$/.test(form.username.trim())) e.username = '3-60 letters, numbers, dot, dash or underscore';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.phone && !/^[0-9 +()-]{7,20}$/.test(form.phone)) e.phone = 'Enter a valid phone number';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) e.password = 'At least 8 characters with a letter and a number';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    if (role === 'OWNER' && !form.email.trim()) e.email = 'Email is required for the Owner';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true); setErr(null);
    const body = { fullName: form.fullName.trim(), username: form.username.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password };
    try {
      if (role === 'OWNER') {
        const { data } = await api.post('/api/auth/register/owner', { ...body, removeDemoData: removeDemo });
        tokenStore.set(data.token);
        setUser(data.user);
        navigate(homeFor(data.user), { replace: true });
      } else {
        const { data } = await api.post('/api/auth/register/staff', body);
        setDone(data);
      }
    } catch (ex) {
      setErr(errorMessage(ex, 'Registration failed'));
      setErrors((x) => ({ ...x, ...fieldErrors(ex) }));
    } finally { setBusy(false); }
  };

  const pwdAdorn = { endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShow(!show)} edge="end" aria-label="toggle password">{show ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment> };

  return (
    <Grid container sx={{ minHeight: '100vh' }}>
      <Grid item md={5} sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', bgcolor: colors.navy }}>
        <Box component="img" src={hero} alt="Freezer storage" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .35 }} />
        <Box sx={{ position: 'relative', p: 6, color: '#fff', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Logo light size={40} />
          <Box>
            <Typography sx={{ fontSize: 30, fontWeight: 800, lineHeight: 1.15, maxWidth: 420 }}>Create your FrostGuard account</Typography>
            <Typography sx={{ mt: 2, color: 'rgba(255,255,255,.8)', maxWidth: 420 }}>
              The Owner registers the business once. Staff sign up here and start working as soon as the Owner approves them.
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,.55)' }}>All activity is logged.</Typography>
        </Box>
      </Grid>
      <Grid item xs={12} md={7} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: colors.bg }}>
        <Box sx={{ width: '100%', maxWidth: 520 }}>
          <Button component={RouterLink} to="/login" startIcon={<ArrowBackIcon />} color="inherit" sx={{ mb: 2, color: 'text.secondary' }}>Back to sign in</Button>
          <Card>
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Box sx={{ display: { md: 'none' }, mb: 2 }}><Logo size={34} /></Box>
              {done ? (
                <Box sx={{ textAlign: 'center', py: 2 }}>
                  <CheckCircleIcon color="success" sx={{ fontSize: 56 }} />
                  <Typography variant="h5" sx={{ mt: 1 }}>Request sent</Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                    Your Staff account <b>@{done.username}</b> is waiting for the Owner&apos;s approval. You can sign in once the Owner approves it.
                  </Typography>
                  <Button component={RouterLink} to="/login" variant="contained" sx={{ mt: 3 }}>Go to sign in</Button>
                </Box>
              ) : !status ? (
                <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress /></Box>
              ) : (
                <>
                  <Typography variant="h5">Create account</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 2 }}>I am registering as</Typography>
                  <ToggleButtonGroup exclusive fullWidth value={role} onChange={(_, v) => v && setRole(v)} sx={{ mb: 2 }} color="primary">
                    <ToggleButton value="OWNER" disabled={ownerClosed} sx={{ py: 1.2, fontWeight: 700 }}>Owner</ToggleButton>
                    <ToggleButton value="STAFF" sx={{ py: 1.2, fontWeight: 700 }}>Staff</ToggleButton>
                  </ToggleButtonGroup>
                  {role === 'OWNER' ? (
                    <Alert severity="info" sx={{ mb: 2 }}>The Owner account controls everything: stock, prices, approvals, staff and reports. It can be registered only once{status.businessName ? ` for ${status.businessName}` : ''}.</Alert>
                  ) : (
                    <Alert severity="info" sx={{ mb: 2 }}>
                      {ownerClosed ? 'The Owner is already registered. ' : ''}Your Staff account stays locked until the Owner approves it and chooses what you can do.
                    </Alert>
                  )}
                  {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
                  <form onSubmit={submit} noValidate>
                    <Grid container spacing={2}>
                      <Grid item xs={12}><TextField label="Full name *" value={form.fullName} onChange={set('fullName')} error={!!errors.fullName} helperText={errors.fullName} autoFocus /></Grid>
                      <Grid item xs={12} sm={6}><TextField label="Username *" value={form.username} onChange={set('username')} error={!!errors.username} helperText={errors.username || 'Used to sign in'} autoComplete="username" /></Grid>
                      <Grid item xs={12} sm={6}><TextField label="Phone" value={form.phone} onChange={set('phone')} error={!!errors.phone} helperText={errors.phone} inputProps={{ inputMode: 'tel' }} /></Grid>
                      <Grid item xs={12}><TextField label={`Email${role === 'OWNER' ? ' *' : ''}`} type="email" value={form.email} onChange={set('email')} error={!!errors.email} helperText={errors.email} /></Grid>
                      <Grid item xs={12} sm={6}><TextField label="Password *" type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} error={!!errors.password} helperText={errors.password || '8+ characters, a letter and a number'} autoComplete="new-password" InputProps={pwdAdorn} /></Grid>
                      <Grid item xs={12} sm={6}><TextField label="Confirm password *" type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} error={!!errors.confirm} helperText={errors.confirm} autoComplete="new-password" /></Grid>
                      {role === 'OWNER' && status.demoDataPresent && (
                        <Grid item xs={12}>
                          <FormControlLabel control={<Checkbox checked={removeDemo} onChange={(e) => setRemoveDemo(e.target.checked)} />}
                            label={<Typography variant="body2">Start fresh: remove the sample DEMO DATA and turn off the demo logins</Typography>} />
                        </Grid>
                      )}
                    </Grid>
                    <Button type="submit" fullWidth size="large" variant="contained" disabled={busy} sx={{ mt: 3, py: 1.3 }} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null}>
                      {role === 'OWNER' ? 'Register business owner' : 'Request staff account'}
                    </Button>
                  </form>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
                    Already have an account? <Link component={RouterLink} to="/login" underline="hover" fontWeight={600}>Sign in</Link>
                  </Typography>
                </>
              )}
            </CardContent>
          </Card>
        </Box>
      </Grid>
    </Grid>
  );
}
