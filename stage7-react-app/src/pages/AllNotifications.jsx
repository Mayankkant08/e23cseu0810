import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box, Typography, FormControl, InputLabel, Select, MenuItem,
  Button, Pagination, CircularProgress, Alert, Snackbar,
  Skeleton, Stack, Chip, Divider, Tooltip, ButtonGroup,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import FilterListIcon from '@mui/icons-material/FilterList';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import { fetchNotifications } from '../services/api';
import NotificationCard from '../components/NotificationCard';
import { normaliseNotification } from '../utils/priorityScore';

const TYPES      = ['All', 'Placement', 'Result', 'Event'];
const PAGE_SIZES = [10, 20, 50];
const READ_KEY   = 'campus_read_ids';

function getReadSet() {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); }
  catch { return new Set(); }
}
function saveReadSet(set) {
  localStorage.setItem(READ_KEY, JSON.stringify([...set]));
}

export default function AllNotifications({ onUnreadChange }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState('');
  const [snackbar, setSnackbar]           = useState('');
  const [page, setPage]                   = useState(1);
  const [limit, setLimit]                 = useState(20);
  const [typeFilter, setTypeFilter]       = useState('All');
  const [totalPages, setTotalPages]       = useState(1);
  const [readIds, setReadIds]             = useState(getReadSet);
  const abortRef = useRef(null);

  const load = useCallback(async (pg = page, lim = limit, type = typeFilter) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError('');
    try {
      const data = await fetchNotifications({ page: pg, limit: lim, notification_type: type });
      const raw  = data.notifications || [];
      const norms = raw.map(normaliseNotification);

      // Merge read state from localStorage
      const currentRead = getReadSet();
      const withRead = norms.map(n => ({ ...n, isRead: currentRead.has(n.id) }));

      setNotifications(withRead);

      // If API returns pagination info use it; else estimate
      const total = data.pagination?.totalPages || Math.ceil((data.total || raw.length) / lim) || 1;
      setTotalPages(Math.max(1, total));

      // Update unread count for navbar badge
      const unread = withRead.filter(n => !n.isRead).length;
      if (onUnreadChange) onUnreadChange(unread);

    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Failed to load notifications. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, typeFilter, onUnreadChange]);

  useEffect(() => { load(page, limit, typeFilter); }, [page, limit, typeFilter]);

  const handleMarkRead = useCallback((id) => {
    const updated = new Set(readIds);
    updated.add(id);
    setReadIds(updated);
    saveReadSet(updated);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    const unread = notifications.filter(n => n.id !== id && !n.isRead).length;
    if (onUnreadChange) onUnreadChange(unread);
    setSnackbar('Marked as read');
  }, [readIds, notifications, onUnreadChange]);

  const handleMarkAllRead = useCallback(() => {
    const updated = new Set(readIds);
    notifications.forEach(n => updated.add(n.id));
    setReadIds(updated);
    saveReadSet(updated);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    if (onUnreadChange) onUnreadChange(0);
    setSnackbar('All notifications marked as read');
  }, [readIds, notifications, onUnreadChange]);

  const handleTypeChange = (e) => { setTypeFilter(e.target.value); setPage(1); };
  const handleLimitChange = (e) => { setLimit(Number(e.target.value)); setPage(1); };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 3 } }}>

      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>All Notifications</Typography>
          {unreadCount > 0 && (
            <Chip
              label={`${unreadCount} unread`}
              size="small"
              sx={{ background: 'rgba(108,99,255,0.2)', color: 'primary.light', fontWeight: 600 }}
            />
          )}
        </Box>
        <Typography variant="body2">
          Stay up-to-date with placement drives, results and campus events.
        </Typography>
      </Box>

      {/* Controls */}
      <Box
        sx={{
          display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2.5,
          p: 1.5, borderRadius: 2, background: 'rgba(18,18,42,0.6)',
          border: '1px solid rgba(108,99,255,0.12)',
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <FilterListIcon sx={{ fontSize: 18, color: 'primary.main' }} />
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Filter:</Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel id="type-filter-label">Type</InputLabel>
          <Select
            labelId="type-filter-label"
            id="select-type-filter"
            value={typeFilter}
            label="Type"
            onChange={handleTypeChange}
          >
            {TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 100 }}>
          <InputLabel id="limit-label">Per page</InputLabel>
          <Select
            labelId="limit-label"
            id="select-per-page"
            value={limit}
            label="Per page"
            onChange={handleLimitChange}
          >
            {PAGE_SIZES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>

        <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
          {unreadCount > 0 && (
            <Button
              id="btn-mark-all-read"
              size="small"
              startIcon={<DoneAllIcon />}
              onClick={handleMarkAllRead}
              variant="outlined"
              sx={{ borderColor: 'rgba(108,99,255,0.3)', color: 'primary.light' }}
            >
              Mark all read
            </Button>
          )}
          <Tooltip title="Refresh" arrow>
            <Button
              id="btn-refresh"
              size="small"
              variant="outlined"
              onClick={() => load(page, limit, typeFilter)}
              sx={{ borderColor: 'rgba(108,99,255,0.3)', minWidth: 36, px: 1 }}
            >
              <RefreshIcon fontSize="small" />
            </Button>
          </Tooltip>
        </Box>
      </Box>

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* List */}
      {loading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={88} sx={{ borderRadius: 2, bgcolor: 'rgba(108,99,255,0.06)' }} />
          ))}
        </Stack>
      ) : notifications.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <NotificationsNoneIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">No notifications found</Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>Try changing the filter or refresh.</Typography>
        </Box>
      ) : (
        <>
          {notifications.map(n => (
            <NotificationCard
              key={n.id}
              notification={n}
              onMarkRead={handleMarkRead}
              showScore={false}
            />
          ))}
        </>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            id="notifications-pagination"
            count={totalPages}
            page={page}
            onChange={(_, v) => setPage(v)}
            color="primary"
            size="medium"
            showFirstButton
            showLastButton
          />
        </Box>
      )}

      {/* Snackbar */}
      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={2500}
        onClose={() => setSnackbar('')}
        message={snackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  );
}
