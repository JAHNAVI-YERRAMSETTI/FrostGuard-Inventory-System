import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../../components/Logo';

export default function NotFound() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 3 }}>
      <Logo size={40} />
      <Typography variant="h3" sx={{ mt: 4, fontWeight: 800 }}>404</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>The page you are looking for does not exist.</Typography>
      <Button variant="contained" component={RouterLink} to="/">Back to home</Button>
    </Box>
  );
}
