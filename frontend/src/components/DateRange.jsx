import { Stack, TextField } from '@mui/material';

export default function DateRange({ from, to, onChange, children }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1.5, '& > *': { ml: '0 !important' }, mb: 2 }}>
      <TextField type="date" label="From" InputLabelProps={{ shrink: true }} value={from || ''} onChange={(e) => onChange({ from: e.target.value, to })} sx={{ width: 170 }} />
      <TextField type="date" label="To" InputLabelProps={{ shrink: true }} value={to || ''} onChange={(e) => onChange({ from, to: e.target.value })} sx={{ width: 170 }} />
      {children}
    </Stack>
  );
}
