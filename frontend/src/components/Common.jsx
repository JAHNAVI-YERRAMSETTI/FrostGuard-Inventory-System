import { Box, Button, Card, CardContent, Chip, CircularProgress, Stack, Tooltip, Typography, Alert } from '@mui/material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { label, tone } from '../utils/format';

export function PageHeader({ title, subtitle, actions, icon }) {
  return (
    <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 2, mb: 2.5, flexDirection: { xs: 'column', sm: 'row' } }}>
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', minWidth: 0 }}>
        {icon && <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: 'rgba(15,139,141,.1)', color: 'secondary.main', display: { xs: 'none', sm: 'flex' }, alignItems: 'center', justifyContent: 'center' }}>{icon}</Box>}
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontSize: { xs: 20, sm: 24 } }}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: .3 }}>{subtitle}</Typography>}
        </Box>
      </Box>
      {actions && <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, width: { xs: '100%', sm: 'auto' }, '& > *': { ml: '0 !important' } }}>{actions}</Stack>}
    </Box>
  );
}

export function StatCard({ label: l, value, icon, color = 'primary.main', hint, onClick, tooltip }) {
  const card = (
    <Card className={onClick ? 'fg-clickable' : undefined} onClick={onClick} sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 1.75, sm: 2.25 }, '&:last-child': { pb: { xs: 1.75, sm: 2.25 } } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', fontSize: { xs: 10.5, sm: 11.5 } }}>{l}</Typography>
            <Typography component="div" sx={{ fontWeight: 700, fontSize: { xs: 20, sm: 26 }, mt: .5, lineHeight: 1.15, wordBreak: 'break-word' }}>{value}</Typography>
            {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
          </Box>
          {icon && <Box sx={{ color, bgcolor: 'action.hover', borderRadius: 2, p: 1, display: 'flex', flexShrink: 0 }}>{icon}</Box>}
        </Box>
      </CardContent>
    </Card>
  );
  return tooltip ? <Tooltip title={tooltip}>{card}</Tooltip> : card;
}

export function StatusChip({ value, text, size = 'small', variant }) {
  if (!value) return <Typography variant="body2" color="text.secondary">—</Typography>;
  const t = tone(value);
  return <Chip size={size} label={text || label(value)} color={t === 'default' ? 'default' : t} variant={variant || (t === 'default' ? 'outlined' : 'filled')} sx={{ height: 24 }} />;
}

export function DemoChip({ show }) {
  if (!show) return null;
  return <Tooltip title="DEMO DATA – sample record for testing. Remove it from Settings before real use."><Chip size="small" label="DEMO" variant="outlined" color="secondary" sx={{ height: 20, fontSize: 10.5, ml: .75 }} /></Tooltip>;
}

export function EmptyState({ icon, title = 'Nothing here yet', message, action }) {
  return (
    <Box sx={{ textAlign: 'center', py: 6, px: 2, color: 'text.secondary' }}>
      <Box sx={{ color: '#b0bac9', mb: 1 }}>{icon || <InboxOutlinedIcon sx={{ fontSize: 48 }} />}</Box>
      <Typography variant="subtitle1" color="text.primary">{title}</Typography>
      {message && <Typography variant="body2" sx={{ maxWidth: 440, mx: 'auto', mt: .5 }}>{message}</Typography>}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}

export function Loading({ text = 'Loading…', minHeight = 220 }) {
  return (
    <Box sx={{ minHeight, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, color: 'text.secondary' }}>
      <CircularProgress size={22} color="secondary" /> <Typography variant="body2">{text}</Typography>
    </Box>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Alert severity="error" action={onRetry && <Button color="inherit" size="small" onClick={onRetry}>Retry</Button>} sx={{ my: 2 }}>
      {message}
    </Alert>
  );
}

export function SectionCard({ title, subtitle, action, children, noPad, sx }) {
  return (
    <Card sx={{ height: '100%', ...sx }}>
      {(title || action) && (
        <Box sx={{ px: 2.25, pt: 2, pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography variant="subtitle1">{title}</Typography>
            {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
          </Box>
          {action}
        </Box>
      )}
      <Box sx={{ px: noPad ? 0 : 2.25, pb: noPad ? 0 : 2.25, pt: noPad ? 0 : .5 }}>{children}</Box>
    </Card>
  );
}

export function HelpTip({ title }) {
  return <Tooltip title={title}><InfoOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary', verticalAlign: 'middle', ml: .5, cursor: 'help' }} /></Tooltip>;
}

export function KeyValue({ items }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
      {items.filter(Boolean).map(([k, v]) => (
        <Box key={k}>
          <Typography variant="caption" color="text.secondary">{k}</Typography>
          <Typography component="div" variant="body2" sx={{ fontWeight: 500, wordBreak: "break-word" }}>{v === null || v === undefined || v === '' ? '—' : v}</Typography>
        </Box>
      ))}
    </Box>
  );
}
