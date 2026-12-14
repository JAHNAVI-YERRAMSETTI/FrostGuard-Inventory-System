import { Box, Typography } from '@mui/material';

/** FrostGuard logo: a shield (protection) with a snowflake (frozen goods). */
export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="FrostGuard logo">
      <rect width="64" height="64" rx="14" fill="#0d2149" />
      <path d="M32 9 L51 17.5 V31 C51 43.5 42.5 51.5 32 55.5 C21.5 51.5 13 43.5 13 31 V17.5 Z" fill="#14a3a3" />
      <path d="M32 9 L51 17.5 V31 C51 43.5 42.5 51.5 32 55.5 Z" fill="#0f8b8d" />
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <line x1="32" y1="20" x2="32" y2="45" />
        <line x1="21.2" y1="26.2" x2="42.8" y2="38.8" />
        <line x1="21.2" y1="38.8" x2="42.8" y2="26.2" />
        <polyline points="28.5,22.5 32,25 35.5,22.5" fill="none" />
        <polyline points="28.5,42.5 32,40 35.5,42.5" fill="none" />
      </g>
    </svg>
  );
}

export default function Logo({ light = false, size = 36, subtitle = true }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
      <LogoMark size={size} />
      <Box sx={{ lineHeight: 1 }}>
        <Typography sx={{ fontWeight: 800, fontSize: size * 0.5, letterSpacing: '-0.02em', color: light ? '#fff' : '#0d2149', lineHeight: 1.1 }}>
          Frost<span style={{ color: '#14a3a3' }}>Guard</span>
        </Typography>
        {subtitle && (
          <Typography sx={{ fontSize: 10.5, color: light ? 'rgba(255,255,255,.65)' : '#667085', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Inventory · Expiry · Stock
          </Typography>
        )}
      </Box>
    </Box>
  );
}
