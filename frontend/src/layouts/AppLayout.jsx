import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  AppBar, Avatar, Badge, Box, Chip, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText,
  ListSubheader, Menu, MenuItem, Toolbar, Tooltip, Typography, useMediaQuery, Alert, Button,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import NotificationsIcon from '@mui/icons-material/NotificationsNoneOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/PersonOutline';
import Logo, { LogoMark } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { adminNav, ownerNav, staffNav } from '../routes/navConfig';
import api from '../services/api';
import { colors } from '../utils/theme';

const FULL = 264;
const MINI = 76;

function isActive(item, loc) {
  const [path, query] = item.path.split('?');
  if (item.exact) return loc.pathname === path;
  if (!loc.pathname.startsWith(path)) return false;
  if (query) return loc.search.includes(query);
  return true;
}

export default function AppLayout() {
  const { user, role, logout, canAny } = useAuth();
  const { business } = useBusiness();
  const mobile = useMediaQuery((t) => t.breakpoints.down('md'));
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('fg_nav_collapsed') === '1');
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState(null);
  const [unread, setUnread] = useState(0);
  const loc = useLocation();
  const navigate = useNavigate();
  const base = role === 'ADMIN' ? '/admin' : '/app';

  const nav = useMemo(() => {
    const src = role === 'ADMIN' ? adminNav : role === 'OWNER' ? ownerNav : staffNav;
    return src.map((g) => ({ ...g, items: g.items.filter((i) => !i.perms || canAny(...i.perms)) })).filter((g) => g.items.length);
  }, [role, canAny]);

  useEffect(() => { setOpen(false); }, [loc.pathname, loc.search]);
  useEffect(() => { localStorage.setItem('fg_nav_collapsed', collapsed ? '1' : '0'); }, [collapsed]);

  useEffect(() => {
    if (role === 'STAFF') return undefined;
    const url = role === 'ADMIN' ? '/api/admin/notifications' : '/api/notifications';
    const load = () => api.get(url).then((r) => setUnread(r.data.unread)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [role, loc.pathname]);

  const mini = !mobile && collapsed;
  const width = mini ? MINI : FULL;
  const showPwdBanner = user?.mustChangePassword;

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: colors.navy, color: '#fff' }}>
      <Box sx={{ px: mini ? 1.5 : 2.5, py: 2.25, display: 'flex', alignItems: 'center', justifyContent: mini ? 'center' : 'space-between' }}>
        {mini ? <LogoMark size={38} /> : <Logo light size={36} />}
      </Box>
      <Divider sx={{ borderColor: 'rgba(255,255,255,.08)' }} />
      <Box sx={{ flex: 1, overflowY: 'auto', px: 1.25, py: 1, '&::-webkit-scrollbar': { width: 6 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,.15)', borderRadius: 3 } }}>
        {nav.map((g) => (
          <List key={g.group} dense disablePadding subheader={!mini && (
            <ListSubheader disableSticky sx={{ bgcolor: 'transparent', color: 'rgba(255,255,255,.45)', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', lineHeight: '30px', mt: 1 }}>{g.group}</ListSubheader>
          )}>
            {mini && <Divider sx={{ borderColor: 'rgba(255,255,255,.06)', my: .75 }} />}
            {g.items.map((item) => {
              const active = isActive(item, loc);
              const btn = (
                <ListItemButton key={item.path} component={RouterLink} to={item.path} selected={active}
                  sx={{ color: active ? '#fff' : 'rgba(255,255,255,.75)', justifyContent: mini ? 'center' : 'flex-start', px: mini ? 1 : 1.5, py: .9,
                    borderLeft: active ? `3px solid ${colors.tealLight}` : '3px solid transparent', '&:hover': { bgcolor: 'rgba(255,255,255,.06)' } }}>
                  <ListItemIcon sx={{ color: active ? colors.tealLight : 'rgba(255,255,255,.6)', minWidth: mini ? 0 : 38 }}>{item.icon}</ListItemIcon>
                  {!mini && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 600 : 500 }} />}
                </ListItemButton>
              );
              return mini ? <Tooltip key={item.path} title={item.label} placement="right">{btn}</Tooltip> : btn;
            })}
          </List>
        ))}
      </Box>
      <Divider sx={{ borderColor: 'rgba(255,255,255,.08)' }} />
      {!mini ? (
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Avatar sx={{ bgcolor: colors.teal, width: 36, height: 36, fontSize: 15 }}>{user?.fullName?.[0]}</Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontSize: 13.5, fontWeight: 600 }} noWrap>{user?.fullName}</Typography>
            <Typography sx={{ fontSize: 11.5, color: 'rgba(255,255,255,.55)' }} noWrap>{role} · {business?.name || 'FrostGuard'}</Typography>
          </Box>
          {!mobile && <IconButton size="small" onClick={() => setCollapsed(true)} sx={{ color: 'rgba(255,255,255,.6)' }}><ChevronLeftIcon /></IconButton>}
        </Box>
      ) : (
        <Box sx={{ p: 1.5, display: 'flex', justifyContent: 'center' }}>
          <IconButton size="small" onClick={() => setCollapsed(false)} sx={{ color: 'rgba(255,255,255,.6)' }}><ChevronRightIcon /></IconButton>
        </Box>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {mobile ? (
        <Drawer open={open} onClose={() => setOpen(false)} PaperProps={{ sx: { width: FULL, border: 0 } }}>{drawer}</Drawer>
      ) : (
        <Drawer variant="permanent" PaperProps={{ sx: { width, border: 0, transition: 'width .2s ease', overflowX: 'hidden' } }} sx={{ width, flexShrink: 0, transition: 'width .2s ease' }}>{drawer}</Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: `1px solid ${colors.border}`, bgcolor: 'rgba(255,255,255,.92)', backdropFilter: 'blur(8px)' }}>
          <Toolbar sx={{ gap: 1, minHeight: { xs: 56, md: 64 } }}>
            {mobile && <IconButton edge="start" onClick={() => setOpen(true)} aria-label="Open menu"><MenuIcon /></IconButton>}
            {mobile && <LogoMark size={30} />}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle2" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>{business?.name || 'Sree Meenakshi Enterprises'}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: { xs: 'none', sm: 'block' } }}>
                {role === 'ADMIN' ? 'Technical administration console' : business?.association}
              </Typography>
            </Box>
            <Chip size="small" label={role} color={role === 'ADMIN' ? 'primary' : role === 'OWNER' ? 'secondary' : 'default'} sx={{ display: { xs: 'none', sm: 'inline-flex' } }} />
            {role !== 'STAFF' && (
              <Tooltip title="Notifications">
                <IconButton onClick={() => navigate(role === 'ADMIN' ? '/admin/notifications' : '/app/notifications')}>
                  <Badge badgeContent={unread} color="error" max={99}><NotificationsIcon /></Badge>
                </IconButton>
              </Tooltip>
            )}
            <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Account menu">
              <Avatar sx={{ width: 34, height: 34, bgcolor: colors.navy, fontSize: 14 }}>{user?.fullName?.[0]}</Avatar>
            </IconButton>
            <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2">{user?.fullName}</Typography>
                <Typography variant="caption" color="text.secondary">@{user?.username} · {role}</Typography>
              </Box>
              <Divider />
              <MenuItem onClick={() => { setAnchor(null); navigate(`${base}/profile`); }}><PersonIcon fontSize="small" sx={{ mr: 1.5 }} />Profile & password</MenuItem>
              <MenuItem onClick={() => { setAnchor(null); logout(); }}><LogoutIcon fontSize="small" sx={{ mr: 1.5 }} />Log out</MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>
        {showPwdBanner && (
          <Alert severity="warning" sx={{ borderRadius: 0 }} action={<Button color="inherit" size="small" onClick={() => navigate(`${base}/profile`)}>Change now</Button>}>
            {user?.demo || user?.protectedAccount
              ? 'You are using a default/demo password. Change it before using FrostGuard for real business.'
              : 'Your password was set by an administrator. Please change it now.'}
          </Alert>
        )}
        <Box component="main" sx={{ flex: 1, p: { xs: 1.5, sm: 2.5, lg: 3 }, maxWidth: 1600, width: '100%', mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
