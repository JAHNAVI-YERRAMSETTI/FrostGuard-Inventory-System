import { createTheme, alpha } from '@mui/material/styles';

export const colors = {
  navy: '#0d2149',
  navyLight: '#16346e',
  teal: '#0f8b8d',
  tealLight: '#14a3a3',
  ice: '#e8f4f8',
  bg: '#f4f6f9',
  border: '#e3e8ef',
  success: '#2e7d32',
  warning: '#ed8b00',
  danger: '#d32f2f',
  text: '#1d2939',
  muted: '#667085',
};

const theme = createTheme({
  palette: {
    primary: { main: colors.navy, light: colors.navyLight, contrastText: '#fff' },
    secondary: { main: colors.teal, light: colors.tealLight, contrastText: '#fff' },
    success: { main: colors.success },
    warning: { main: colors.warning, contrastText: '#fff' },
    error: { main: colors.danger },
    info: { main: '#1e88e5' },
    background: { default: colors.bg, paper: '#ffffff' },
    text: { primary: colors.text, secondary: colors.muted },
    divider: colors.border,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Inter, Roboto, "Segoe UI", Arial, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8, paddingInline: 16, minHeight: 38 } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: `1px solid ${colors.border}`, borderRadius: 12 } },
    },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, color: colors.muted, background: '#f8fafc', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: '0.03em' },
        root: { borderColor: colors.border, fontSize: 14 },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 6 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 14 } } },
    MuiTooltip: { styleOverrides: { tooltip: { fontSize: 12.5, background: colors.navy } } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8, marginBottom: 2,
          '&.Mui-selected': { background: alpha(colors.tealLight, 0.18), color: '#fff' },
          '&.Mui-selected:hover': { background: alpha(colors.tealLight, 0.26) },
        },
      },
    },
  },
});

export default theme;
