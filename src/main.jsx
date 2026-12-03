import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, CssBaseline, createTheme } from '@mui/material';
import App from './App.jsx';

const theme = createTheme({
  palette: { mode: 'light', primary: { main: '#15665e' }, background: { default: '#f5f7f7', paper: '#ffffff' }, text: { primary: '#182e34', secondary: '#52636a' } },
  typography: { fontFamily: 'Inter, system-ui, -apple-system, "Noto Sans TC", sans-serif', h3: { fontWeight: 800 }, h5: { fontWeight: 700 }, button: { textTransform: 'none', fontWeight: 600 } },
  shape: { borderRadius: 12 },
});

createRoot(document.getElementById('root')).render(<React.StrictMode><ThemeProvider theme={theme}><CssBaseline/><App/></ThemeProvider></React.StrictMode>);
