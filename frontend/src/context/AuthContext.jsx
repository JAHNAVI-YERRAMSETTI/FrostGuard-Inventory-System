import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { setUnauthorizedHandler, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export const homeFor = (user) => (user?.role === 'ADMIN' ? '/admin' : '/app');

/** Global authentication state: current user, role, permissions (React Context API). */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const logout = useCallback((expired = false) => {
    tokenStore.clear();
    setUser(null);
    navigate('/login', { replace: true, state: expired ? { expired: true } : undefined });
  }, [navigate]);

  useEffect(() => { setUnauthorizedHandler(() => logout(true)); }, [logout]);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/api/auth/me');
    setUser(data);
    return data;
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) { setLoading(false); return; }
    refreshUser().catch(() => tokenStore.clear()).finally(() => setLoading(false));
  }, [refreshUser]);

  const login = async (username, password) => {
    const { data } = await api.post('/api/auth/login', { username, password });
    tokenStore.set(data.token);
    setUser(data.user);
    return data.user;
  };

  const value = useMemo(() => {
    const perms = new Set(user?.permissions || []);
    return {
      user, loading, login, logout, refreshUser, setUser,
      role: user?.role,
      isAdmin: user?.role === 'ADMIN',
      isOwner: user?.role === 'OWNER',
      isStaff: user?.role === 'STAFF',
      /** owners implicitly hold every business permission */
      can: (p) => user?.role === 'OWNER' || perms.has(p),
      canAny: (...ps) => user?.role === 'OWNER' || ps.some((p) => perms.has(p)),
    };
  }, [user, loading, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
