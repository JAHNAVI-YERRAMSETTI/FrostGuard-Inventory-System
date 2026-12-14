import { Tab, Tabs } from '@mui/material';
import { useSearchParams } from 'react-router-dom';

/** Tabs synced with ?tab= so menu links like /app/stock?tab=out open the right tab. */
export function useTab(def) {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || def;
  const setTab = (t) => { const n = new URLSearchParams(sp); n.set('tab', t); n.delete('new'); setSp(n, { replace: true }); };
  return [tab, setTab, sp];
}

export default function TabsBar({ value, onChange, tabs }) {
  return (
    <Tabs value={tabs.some((t) => t.value === value) ? value : tabs[0]?.value} onChange={(_, v) => onChange(v)} variant="scrollable" allowScrollButtonsMobile sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
      {tabs.map((t) => <Tab key={t.value} value={t.value} label={t.label} icon={t.icon} iconPosition="start" sx={{ minHeight: 48 }} />)}
    </Tabs>
  );
}
