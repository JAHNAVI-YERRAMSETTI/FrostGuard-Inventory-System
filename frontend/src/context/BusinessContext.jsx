import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const BusinessContext = createContext(null);

/** Public business profile (name, address, contact) shared by landing page, sidebar and reports. */
export function BusinessProvider({ children }) {
  const [business, setBusiness] = useState(null);
  const load = useCallback(() => api.get('/api/public/business').then((r) => setBusiness(r.data)).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  return <BusinessContext.Provider value={{ business, reload: load }}>{children}</BusinessContext.Provider>;
}

export const useBusiness = () => useContext(BusinessContext) || { business: null, reload: () => {} };
