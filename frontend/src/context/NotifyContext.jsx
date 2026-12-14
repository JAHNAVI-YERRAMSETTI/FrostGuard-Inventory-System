import { createContext, useCallback, useContext, useState } from 'react';
import { Snackbar, Alert } from '@mui/material';

const NotifyContext = createContext(null);

export function NotifyProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const notify = useCallback((text, severity = 'success') => setMsg({ text, severity, key: Date.now() }), []);
  const value = {
    notify,
    success: (t) => notify(t, 'success'),
    error: (t) => notify(t, 'error'),
    warning: (t) => notify(t, 'warning'),
    info: (t) => notify(t, 'info'),
  };
  return (
    <NotifyContext.Provider value={value}>
      {children}
      <Snackbar key={msg?.key} open={!!msg} autoHideDuration={msg?.severity === 'error' ? 7000 : 4000}
        onClose={(_, r) => r !== 'clickaway' && setMsg(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {msg ? <Alert variant="filled" severity={msg.severity} onClose={() => setMsg(null)} sx={{ maxWidth: 560 }}>{msg.text}</Alert> : undefined}
      </Snackbar>
    </NotifyContext.Provider>
  );
}

export const useNotify = () => useContext(NotifyContext);
