import { useState } from 'react';
import { useLocation, useNavigate, Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Card, CardContent, IconButton, InputAdornment, Link, TextField, Typography, CircularProgress, Divider, Grid } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Logo from '../../components/Logo';
import { useAuth, homeFor } from '../../context/AuthContext';
import { errorMessage } from '../../services/api';
import { colors } from '../../utils/theme';
import hero from '../../assets/images/freezer-storage.jpg';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(null);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!form.username.trim() || !form.password) return;
    setBusy(true); setErr(null);
    try {
      const u = await login(form.username.trim(), form.password);
      const from = loc.state?.from;
      const home = homeFor(u);
      navigate(from && from.startsWith(home) ? from : home, { replace: true });
    } catch (ex) {
      setErr(errorMessage(ex, 'Login failed'));
    } finally { setBusy(false); }
  };

  return (
    <Grid container sx={{ minHeight: '100vh' }}>
      <Grid item md={6} sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', bgcolor: colors.navy }}>
        <Box component="img" src={hero} alt="Freezer storage" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .35 }} />
        <Box sx={{ position: 'relative', p: 6, color: '#fff', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Logo light size={40} />
          <Box>
            <Typography sx={{ fontSize: 34, fontWeight: 800, lineHeight: 1.15, maxWidth: 460 }}>Every carton tracked. Every expiry on time.</Typography>
            <Typography sx={{ mt: 2, color: 'rgba(255,255,255,.75)', maxWidth: 440 }}>Batch-wise stock, FEFO supplies, wastage control and freezer monitoring for Sree Meenakshi Enterprises.</Typography>
          </Box>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,.55)' }}>Authorised users only. All activity is logged.</Typography>
        </Box>
      </Grid>
      <Grid item xs={12} md={6} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: colors.bg }}>
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          <Button component={RouterLink} to="/" startIcon={<ArrowBackIcon />} color="inherit" sx={{ mb: 2, color: 'text.secondary' }}>Back to home</Button>
          <Card>
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Box sx={{ display: { md: 'none' }, mb: 2 }}><Logo size={34} /></Box>
              <Typography variant="h5">Sign in</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 3 }}>Sign in with your FrostGuard username and password.</Typography>
              {loc.state?.expired && <Alert severity="info" sx={{ mb: 2 }}>Your session expired. Please sign in again.</Alert>}
              {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
              <form onSubmit={submit} noValidate>
                <TextField label="Username" autoFocus autoComplete="username" value={form.username} sx={{ mb: 2 }} placeholder="e.g. owner"
                  onChange={(e) => setForm({ ...form, username: e.target.value })} error={touched && !form.username.trim()} helperText={touched && !form.username.trim() ? 'Username is required' : ' '} size="medium" />
                <TextField label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} size="medium"
                  onChange={(e) => setForm({ ...form, password: e.target.value })} error={touched && !form.password} helperText={touched && !form.password ? 'Password is required' : ' '}
                  InputProps={{ endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShow(!show)} edge="end" aria-label="toggle password">{show ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment> }} />
                <Button type="submit" fullWidth size="large" variant="contained" disabled={busy} sx={{ mt: 1, py: 1.3 }} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null}>Sign in</Button>
              </form>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5, textAlign: 'center' }}>
                New here? <Link component={RouterLink} to="/register" underline="hover" fontWeight={600}>Create an account</Link>
              </Typography>
              <Divider sx={{ my: 3 }} />
              <Typography variant="caption" color="text.secondary" component="div">
                Forgot your password? Contact the Owner (staff) or the FrostGuard administrator to reset it.
              </Typography>
            </CardContent>
          </Card>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 2 }}>
            © {new Date().getFullYear()} FrostGuard · <Link component={RouterLink} to="/" underline="hover">Sree Meenakshi Enterprises</Link>
          </Typography>
        </Box>
      </Grid>
    </Grid>
  );
}
