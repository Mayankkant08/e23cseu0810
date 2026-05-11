import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#6C63FF',
      light: '#9D97FF',
      dark: '#4A42CC',
      contrastText: '#fff',
    },
    secondary: {
      main: '#FF6584',
      light: '#FF9AAF',
      dark: '#CC3C5A',
    },
    background: {
      default: '#0A0A1A',
      paper: '#12122A',
    },
    success: { main: '#00D9A3' },
    warning: { main: '#FFB347' },
    error:   { main: '#FF4D6D' },
    info:    { main: '#38BDF8' },
    text: {
      primary:   '#E8E8F8',
      secondary: '#9898C0',
    },
    divider: 'rgba(108,99,255,0.15)',
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.5px' },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500 },
    body2: { color: '#9898C0' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundImage:
            'radial-gradient(ellipse at 20% 20%, rgba(108,99,255,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(255,101,132,0.06) 0%, transparent 60%)',
          minHeight: '100vh',
        },
        '*::-webkit-scrollbar': { width: '6px' },
        '*::-webkit-scrollbar-track': { background: 'transparent' },
        '*::-webkit-scrollbar-thumb': { background: '#6C63FF55', borderRadius: '3px' },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(108,99,255,0.12)',
          transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.15s',
          '&:hover': {
            borderColor: 'rgba(108,99,255,0.4)',
            boxShadow: '0 4px 24px rgba(108,99,255,0.15)',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, fontSize: '0.7rem', letterSpacing: '0.05em' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, borderRadius: 8 },
        containedPrimary: {
          background: 'linear-gradient(135deg, #6C63FF 0%, #9D97FF 100%)',
          boxShadow: '0 4px 15px rgba(108,99,255,0.35)',
          '&:hover': { boxShadow: '0 6px 20px rgba(108,99,255,0.5)' },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'rgba(10,10,26,0.85)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(108,99,255,0.15)',
          boxShadow: 'none',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, fontSize: '0.9rem' },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          '& fieldset': { borderColor: 'rgba(108,99,255,0.25)' },
          '&:hover fieldset': { borderColor: 'rgba(108,99,255,0.5) !important' },
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: {
          '&.Mui-selected': {
            background: 'linear-gradient(135deg, #6C63FF 0%, #9D97FF 100%)',
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { fontSize: '0.75rem', borderRadius: 6 },
      },
    },
  },
});

export default theme;
