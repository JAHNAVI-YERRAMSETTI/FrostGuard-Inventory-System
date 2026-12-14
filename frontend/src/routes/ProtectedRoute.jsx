import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext';
import { Loading, EmptyState } from '../components/Common';
import LockIcon from '@mui/icons-material/LockOutlined';
import { Button } from '@mui/material';

/** Client-side guard (the backend enforces the same rules on every API call). */
export default function ProtectedRoute({ roles, perms, children }) {
  const { user, loading, canAny } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading text="Checking your session…" minHeight="60vh" />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  // accounts whose password was set by someone else must change it before working
  if (user.mustChangePassword && !user.demo && !user.protectedAccount && !loc.pathname.endsWith('/profile')) {
    return <Navigate to={`${homeFor(user)}/profile`} replace state={{ forced: true }} />;
  }
  if (perms && user.role === 'STAFF' && !canAny(...perms)) {
    return <EmptyState icon={<LockIcon sx={{ fontSize: 48 }} />} title="Access restricted" message="Your account does not have permission for this page. Ask the Owner to enable it in User Management." action={<Button variant="contained" href="/app">Go to dashboard</Button>} />;
  }
  return children;
}
