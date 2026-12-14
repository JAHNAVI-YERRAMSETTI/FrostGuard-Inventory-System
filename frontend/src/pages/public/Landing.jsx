import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Box, Button, Card, CardContent, Container, Drawer, Grid, IconButton, List, ListItemButton, Stack, Toolbar, Typography, Divider, Chip,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LoginIcon from '@mui/icons-material/Login';
import Inventory2Icon from '@mui/icons-material/Inventory2Outlined';
import LayersIcon from '@mui/icons-material/LayersOutlined';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined';
import AcUnitIcon from '@mui/icons-material/AcUnitOutlined';
import InsightsIcon from '@mui/icons-material/InsightsOutlined';
import DescriptionIcon from '@mui/icons-material/DescriptionOutlined';
import LowPriorityIcon from '@mui/icons-material/LowPriorityOutlined';
import PhoneIcon from '@mui/icons-material/PhoneOutlined';
import EmailIcon from '@mui/icons-material/EmailOutlined';
import PlaceIcon from '@mui/icons-material/PlaceOutlined';
import VerifiedIcon from '@mui/icons-material/VerifiedOutlined';
import Logo from '../../components/Logo';
import { CategoryArt } from '../../components/CategoryArt';
import { useBusiness } from '../../context/BusinessContext';
import { useAuth, homeFor } from '../../context/AuthContext';
import { colors } from '../../utils/theme';
import hero from '../../assets/images/hero-warehouse.jpg';
import freezer from '../../assets/images/freezer-storage.jpg';
import distribution from '../../assets/images/distribution.jpg';
import productsImg from '../../assets/images/products.jpg';

const FALLBACK = {
  name: 'Sree Meenakshi Enterprises', type: 'Frozen Food Stockist and Supplier',
  association: 'Super Stockist for Coastal Andhra Pradesh – Vadilal International Ltd.',
  address: 'Building No. 39 & 40, IDA Street, Dowleswaram, Rajahmundry, Andhra Pradesh – 533125',
  phone: '98857 90659', email: 'rjysme@gmail.com', tagline: 'Quality is our Motto',
  categories: [
    ['Ice Cream', 'icecream'], ['Paneer and Cheese', 'paneer'], ['Curd', 'curd'], ['Plant-Based Products', 'plant'],
    ['Frozen Vegetarian Products', 'veg'], ['Frozen Meat Alternatives', 'meatalt'], ['Frozen Seafood Alternatives', 'seafoodalt'],
    ['Burger Patties and Snacks', 'snacks'], ['Other Products', 'other'],
  ].map(([name, imageKey]) => ({ name, imageKey })),
};

const FEATURES = [
  [<Inventory2Icon />, 'Inventory management', 'One live catalogue of every product with stock calculated from real batches – no manual registers.'],
  [<LayersIcon />, 'Batch tracking', 'Every carton is tracked by batch, supplier, expiry date and freezer location.'],
  [<EventBusyIcon />, 'Expiry monitoring', 'Alerts at 30, 15, 7 and 3 days and a transparent risk score so nothing expires unnoticed.'],
  [<LowPriorityIcon />, 'FEFO allocation', 'Supplies automatically pick the earliest-expiring sellable batch first.'],
  [<DeleteSweepIcon />, 'Wastage control', 'Damaged, thawed or expired stock is reported, approved and valued at actual cost.'],
  [<AcUnitIcon />, 'Freezer management', 'Location-wise stock, transfers between freezers and temperature logs with limit alerts.'],
  [<InsightsIcon />, 'Analytics', 'Supply trends by product, customer and category with an operational profit estimate.'],
  [<DescriptionIcon />, 'Reports', 'Sixteen business reports downloadable as PDF or Excel with filters.'],
];

export default function Landing() {
  const { business } = useBusiness();
  const { user } = useAuth();
  const b = { ...FALLBACK, ...(business || {}) };
  const cats = business?.categories?.length ? business.categories : FALLBACK.categories;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = [['Home', 'home'], ['About', 'about'], ['Features', 'features'], ['Contact', 'contact']];
  const go = (id) => { setOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
  const loginBtn = () => navigate(user ? homeFor(user) : '/login');

  return (
    <Box sx={{ bgcolor: '#fff' }}>
      <AppBar position="sticky" elevation={0} color="inherit" sx={{ borderBottom: `1px solid ${colors.border}`, bgcolor: 'rgba(255,255,255,.95)', backdropFilter: 'blur(8px)' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 2 }}>
            <Box sx={{ cursor: 'pointer' }} onClick={() => go('home')}><Logo size={34} /></Box>
            <Box sx={{ flex: 1 }} />
            <Stack direction="row" spacing={.5} sx={{ display: { xs: 'none', md: 'flex' } }}>
              {links.map(([l, id]) => <Button key={id} color="inherit" onClick={() => go(id)} sx={{ color: 'text.secondary', fontWeight: 500 }}>{l}</Button>)}
            </Stack>
            <Button variant="contained" color="secondary" startIcon={<LoginIcon />} onClick={loginBtn} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>{user ? 'Open dashboard' : 'Login'}</Button>
            <IconButton sx={{ display: { md: 'none' } }} onClick={() => setOpen(true)} aria-label="menu"><MenuIcon /></IconButton>
          </Toolbar>
        </Container>
      </AppBar>
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 260, p: 2 }}>
          <Logo size={30} />
          <List sx={{ mt: 2 }}>{links.map(([l, id]) => <ListItemButton key={id} onClick={() => go(id)}>{l}</ListItemButton>)}</List>
          <Button fullWidth variant="contained" color="secondary" onClick={loginBtn} startIcon={<LoginIcon />}>{user ? 'Open dashboard' : 'Login'}</Button>
        </Box>
      </Drawer>

      {/* Hero */}
      <Box id="home" sx={{ position: 'relative', color: '#fff', overflow: 'hidden', bgcolor: colors.navy }}>
        <Box component="img" src={hero} alt="Frozen food cold-storage warehouse" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .45 }} />
        <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${colors.navy} 0%, rgba(13,33,73,.85) 45%, rgba(13,33,73,.25) 100%)` }} />
        <Container maxWidth="lg" sx={{ position: 'relative', py: { xs: 8, md: 14 } }}>
          <Box sx={{ maxWidth: 640 }}>
            <Chip icon={<AcUnitIcon sx={{ color: '#fff !important' }} />} label={b.name} sx={{ bgcolor: 'rgba(20,163,163,.25)', color: '#fff', mb: 2.5, fontWeight: 600 }} />
            <Typography component="h1" sx={{ fontSize: { xs: 32, sm: 42, md: 52 }, fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.03em' }}>
              FrostGuard – Smarter Frozen Food Inventory Management.
            </Typography>
            <Typography sx={{ mt: 2.5, fontSize: { xs: 16, md: 19 }, color: 'rgba(255,255,255,.82)', maxWidth: 560 }}>
              Manage products, monitor stock, track expiry dates and simplify daily inventory operations.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 4 }}>
              <Button size="large" variant="contained" color="secondary" startIcon={<LoginIcon />} onClick={loginBtn} sx={{ px: 4, py: 1.4 }}>{user ? 'Open dashboard' : 'Login to FrostGuard'}</Button>
              {!user && <Button size="large" variant="outlined" onClick={() => navigate('/register')} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)', px: 4, '&:hover': { borderColor: '#fff' } }}>Create account</Button>}
              <Button size="large" variant="outlined" onClick={() => go('features')} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)', px: 4, '&:hover': { borderColor: '#fff' } }}>Explore features</Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* About */}
      <Container id="about" maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
        <Grid container spacing={{ xs: 4, md: 6 }} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography variant="overline" color="secondary" fontWeight={700}>About the business</Typography>
            <Typography variant="h4" sx={{ mt: 1, fontSize: { xs: 26, md: 34 } }}>{b.name}</Typography>
            <Typography color="text.secondary" sx={{ mt: .5, fontWeight: 600 }}>{b.type}</Typography>
            <Typography sx={{ mt: 2, color: 'text.secondary', lineHeight: 1.75 }}>{b.about}</Typography>
            <Stack spacing={1.5} sx={{ mt: 3 }}>
              <Box sx={{ display: 'flex', gap: 1.5 }}><VerifiedIcon color="secondary" /><Typography>{b.association}</Typography></Box>
              <Box sx={{ display: 'flex', gap: 1.5 }}><PlaceIcon color="secondary" /><Typography>{b.address}</Typography></Box>
              {b.tagline && <Box sx={{ display: 'flex', gap: 1.5 }}><AcUnitIcon color="secondary" /><Typography fontWeight={600}>{b.tagline}</Typography></Box>}
            </Stack>
          </Grid>
          <Grid item xs={12} md={6}>
            <Grid container spacing={2}>
              <Grid item xs={12}><Box component="img" src={distribution} alt="Frozen food distribution" sx={{ width: '100%', height: { xs: 200, md: 240 }, objectFit: 'cover', borderRadius: 3 }} /></Grid>
              <Grid item xs={6}><Box component="img" src={freezer} alt="Freezer storage" sx={{ width: '100%', height: { xs: 130, md: 170 }, objectFit: 'cover', borderRadius: 3 }} /></Grid>
              <Grid item xs={6}><Box component="img" src={productsImg} alt="Ice cream and frozen snacks" sx={{ width: '100%', height: { xs: 130, md: 170 }, objectFit: 'cover', borderRadius: 3 }} /></Grid>
            </Grid>
          </Grid>
        </Grid>
      </Container>

      {/* Categories */}
      <Box sx={{ bgcolor: colors.bg, py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Typography variant="overline" color="secondary" fontWeight={700}>What we supply</Typography>
          <Typography variant="h4" sx={{ mt: 1, mb: 4, fontSize: { xs: 26, md: 34 } }}>Product categories</Typography>
          <Grid container spacing={2}>
            {cats.map((c) => (
              <Grid item xs={6} sm={4} md={4} lg={4} key={c.name}>
                <Card sx={{ height: '100%' }}>
                  <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, p: { xs: 1.5, sm: 2 } }}>
                    <CategoryArt imageKey={c.imageKey} size={56} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={600} sx={{ fontSize: { xs: 14, sm: 15.5 } }}>{c.name}</Typography>
                      {c.description && <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>{c.description}</Typography>}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Features */}
      <Container id="features" maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
        <Typography variant="overline" color="secondary" fontWeight={700}>Inside FrostGuard</Typography>
        <Typography variant="h4" sx={{ mt: 1, mb: 1, fontSize: { xs: 26, md: 34 } }}>Built for daily frozen-food operations</Typography>
        <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 700 }}>From receiving stock to supplying supermarkets, hotels and restaurants – every carton is accounted for with simple, transparent business rules.</Typography>
        <Grid container spacing={2.5}>
          {FEATURES.map(([icon, title, text]) => (
            <Grid item xs={12} sm={6} md={3} key={title}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: 'rgba(15,139,141,.1)', color: 'secondary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1.5 }}>{icon}</Box>
                  <Typography fontWeight={700}>{title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .75, lineHeight: 1.65 }}>{text}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Contact */}
      <Box id="contact" sx={{ bgcolor: colors.navy, color: '#fff', py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={5}>
              <Typography variant="overline" sx={{ color: colors.tealLight, fontWeight: 700 }}>Contact</Typography>
              <Typography variant="h4" sx={{ mt: 1, fontSize: { xs: 26, md: 34 } }}>Get in touch</Typography>
              <Typography sx={{ mt: 1.5, color: 'rgba(255,255,255,.7)' }}>Supplies for shops, supermarkets, hotels and restaurants. Function orders are also taken.</Typography>
            </Grid>
            <Grid item xs={12} md={7}>
              <Grid container spacing={2}>
                {[[<PhoneIcon />, 'Phone', b.phone, `tel:${String(b.phone).replace(/\s/g, '')}`], [<EmailIcon />, 'Email', b.email, `mailto:${b.email}`], [<PlaceIcon />, 'Address', b.address]].map(([icon, l, v, href]) => (
                  <Grid item xs={12} sm={l === 'Address' ? 12 : 6} key={l}>
                    <Box component={href ? 'a' : 'div'} href={href} sx={{ display: 'flex', gap: 1.5, p: 2, borderRadius: 2, bgcolor: 'rgba(255,255,255,.06)', textDecoration: 'none', color: '#fff' }}>
                      <Box sx={{ color: colors.tealLight }}>{icon}</Box>
                      <Box><Typography variant="caption" sx={{ color: 'rgba(255,255,255,.6)' }}>{l}</Typography><Typography fontWeight={600} sx={{ wordBreak: 'break-word' }}>{v}</Typography></Box>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: '#081634', color: 'rgba(255,255,255,.7)', py: 4 }}>
        <Container maxWidth="lg">
          <Grid container spacing={3}>
            <Grid item xs={12} md={5}>
              <Logo light size={30} />
              <Typography variant="body2" sx={{ mt: 1.5 }}>{b.name} · {b.type}</Typography>
              <Typography variant="body2">{b.association}</Typography>
            </Grid>
            <Grid item xs={6} md={3}>
              <Typography fontWeight={700} color="#fff" sx={{ mb: 1 }}>Navigate</Typography>
              {links.map(([l, id]) => <Typography key={id} variant="body2" sx={{ cursor: 'pointer', mb: .5, '&:hover': { color: '#fff' } }} onClick={() => go(id)}>{l}</Typography>)}
              <Typography variant="body2" sx={{ cursor: 'pointer', '&:hover': { color: '#fff' } }} onClick={loginBtn}>Login</Typography>
            </Grid>
            <Grid item xs={6} md={4}>
              <Typography fontWeight={700} color="#fff" sx={{ mb: 1 }}>Reach us</Typography>
              <Typography variant="body2">{b.phone}</Typography>
              <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>{b.email}</Typography>
              <Typography variant="body2">Dowleswaram, Rajahmundry</Typography>
            </Grid>
          </Grid>
          <Divider sx={{ borderColor: 'rgba(255,255,255,.1)', my: 3 }} />
          <Typography variant="caption">© {new Date().getFullYear()} {b.name}. FrostGuard – Intelligent Inventory, Expiry and Stock Monitoring System. All rights reserved.</Typography>
        </Container>
      </Box>
    </Box>
  );
}
