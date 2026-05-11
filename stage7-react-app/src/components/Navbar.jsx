import React, { useState, useCallback, useEffect } from 'react';
import {
  AppBar, Toolbar, Typography, Tabs, Tab, Box, Badge,
  IconButton, Tooltip, useMediaQuery, Drawer, List,
  ListItem, ListItemText, Divider, Avatar,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import NotificationsIcon from '@mui/icons-material/Notifications';
import StarIcon from '@mui/icons-material/Star';
import MenuIcon from '@mui/icons-material/Menu';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Navbar({ unreadCount = 0 }) {
  const theme    = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentTab = location.pathname === '/priority' ? 1 : 0;

  const handleTabChange = useCallback((_, val) => {
    navigate(val === 0 ? '/' : '/priority');
    setDrawerOpen(false);
  }, [navigate]);

  const navItems = [
    { label: 'All Notifications', icon: <NotificationsIcon fontSize="small" />, path: '/' },
    { label: 'Priority Inbox',    icon: <StarIcon fontSize="small" />,          path: '/priority' },
  ];

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ gap: 1, minHeight: { xs: 56, sm: 64 } }}>

        {/* Logo */}
        <Avatar
          sx={{
            width: 34, height: 34, mr: 1,
            background: 'linear-gradient(135deg, #6C63FF 0%, #FF6584 100%)',
            fontSize: '1rem', fontWeight: 800,
          }}
        >
          C
        </Avatar>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            background: 'linear-gradient(135deg, #6C63FF, #9D97FF)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            flexGrow: isMobile ? 1 : 0,
            mr: 3,
            letterSpacing: '-0.5px',
          }}
        >
          CampusNotify
        </Typography>

        {/* Desktop Tabs */}
        {!isMobile && (
          <Tabs
            value={currentTab}
            onChange={handleTabChange}
            sx={{ flexGrow: 1 }}
            TabIndicatorProps={{
              style: {
                background: 'linear-gradient(135deg, #6C63FF 0%, #9D97FF 100%)',
                height: 3, borderRadius: 2,
              },
            }}
          >
            <Tab
              id="tab-all-notifications"
              label={
                <Badge badgeContent={unreadCount} color="error" max={99}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, pr: unreadCount > 0 ? 1.5 : 0 }}>
                    <NotificationsIcon fontSize="small" />
                    All Notifications
                  </Box>
                </Badge>
              }
            />
            <Tab
              id="tab-priority-inbox"
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                  <StarIcon fontSize="small" />
                  Priority Inbox
                </Box>
              }
            />
          </Tabs>
        )}

        {/* Mobile unread badge */}
        {isMobile && (
          <Badge badgeContent={unreadCount} color="error" max={99} sx={{ mr: 1 }}>
            <NotificationsIcon sx={{ color: 'primary.main' }} />
          </Badge>
        )}

        {/* Mobile Menu */}
        {isMobile && (
          <>
            <IconButton
              id="btn-mobile-menu"
              color="inherit"
              edge="end"
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </IconButton>
            <Drawer
              anchor="right"
              open={drawerOpen}
              onClose={() => setDrawerOpen(false)}
              PaperProps={{ sx: { width: 240, background: '#12122A', pt: 2 } }}
            >
              <Typography variant="h6" sx={{ px: 2, mb: 1, fontWeight: 800, color: 'primary.main' }}>
                CampusNotify
              </Typography>
              <Divider sx={{ borderColor: 'divider', mb: 1 }} />
              <List>
                {navItems.map((item, idx) => (
                  <ListItem
                    key={item.path}
                    button
                    selected={currentTab === idx}
                    onClick={() => handleTabChange(null, idx)}
                    sx={{
                      borderRadius: 2, mx: 1, mb: 0.5,
                      '&.Mui-selected': { background: 'rgba(108,99,255,0.15)' },
                    }}
                  >
                    <Box sx={{ mr: 1.5, color: 'primary.main' }}>{item.icon}</Box>
                    <ListItemText primary={item.label} />
                  </ListItem>
                ))}
              </List>
            </Drawer>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
