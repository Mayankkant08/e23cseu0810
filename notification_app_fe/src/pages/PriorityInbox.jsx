import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box, Typography, FormControl, InputLabel, Select, MenuItem,
  Button, CircularProgress, Alert, Snackbar, Slider, Stack,
  Chip, Divider, Skeleton, Tooltip, InputAdornment, TextField,
  Paper, Grid,
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import WorkIcon from '@mui/icons-material/Work';
import AssessmentIcon from '@mui/icons-material/Assessment';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RefreshIcon from '@mui/icons-material/Refresh';
import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import { fetchNotifications } from '../services/api';
import NotificationCard from '../components/NotificationCard';
import { getTopN, normaliseNotification, WEIGHTS } from '../utils/priorityScore';

const TYPES = ['All', 'Placement', 'Result', 'Event'];

const TYPE_COLORS = { Placement: '#FFB347', Result: '#00D9A3', Event: '#38BDF8' };

const READ_KEY = 'campus_read_ids';
function getReadSet() {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); }
  catch { return new Set(); }
}
function saveReadSet(set) {
  localStorage.setItem(READ_KEY, JSON.stringify([...set]));
}

export default function PriorityInbox({ onUnreadChange }) {
  const [allNotifications, setAllNotifications] = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [error, setError]                       = useState('');
  const [snackbar, setSnackbar]                 = useState('');
  const [topN, setTopN]                         = useState(10);
  const [typeFilter, setTypeFilter]             = useState('All');
  const [readIds, setReadIds]                   = useState(getReadSet);
  const abortRef = useRef(null);

  // Fetch ALL notifications (no pagination, large limit)
  const load = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    setError('');
    try {
      // Fetch a large batch to compute priority across all
      const data = await fetchNotifications({ page: 1, limit: 100 });
      const raw  = data.notifications || [];
      const normed = raw.map(normaliseNotification);
      setAllNotifications(normed);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  // Compute top-N whenever inputs change
  const prioritized = React.useMemo(() => {
    let pool = allNotifications;
    if (typeFilter !== 'All') {
      pool = pool.filter(n => n.type === typeFilter);
    }
    const currentRead = getReadSet();
    const withRead = pool.map(n => ({ ...n, isRead: currentRead.has(n.id) }));
    return getTopN(withRead, topN);
  }, [allNotifications, topN, typeFilter, readIds]);

  const handleMarkRead = useCallback((id) => {
    const updated = new Set(readIds);
    updated.add(id);
    setReadIds(updated);
    saveReadSet(updated);
    setSnackbar('Marked as read');
  }, [readIds]);

  const unreadInTop = prioritized.filter(n => !n.isRead).length;

  // Summary stats
  const typeBreakdown = React.useMemo(() => {
    const counts = { Placement: 0, Result: 0, Event: 0 };
    prioritized.forEach(n => { if (counts[n.type] != null) counts[n.type]++; });
    return counts;
  }, [prioritized]);

  return (
    <Box sx={{ maxWidth: 850, mx: 'auto', px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 3 } }}>

      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
          <StarIcon sx={{ color: '#FFB347', fontSize: 28 }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Priority Inbox</Typography>
          {unreadInTop > 0 && (
            <Chip
              label={`${unreadInTop} unread`}
              size="small"
              sx={{ background: 'rgba(255,179,71,0.2)', color: '#FFB347', fontWeight: 600 }}
            />
          )}
        </Box>
        <Typography variant="body2">
          Top notifications ranked by type importance × recency. Placement notifications always surface first.
        </Typography>
      </Box>

      {/* Controls Panel */}
      <Paper
        elevation={0}
        sx={{
          mb: 3, p: 2.5, borderRadius: 2,
          background: 'rgba(18,18,42,0.7)',
          border: '1px solid rgba(108,99,255,0.15)',
        }}
      >
        <Grid container spacing={3} alignItems="center">
          {/* N Slider */}
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <EmojiObjectsIcon sx={{ fontSize: 18, color: 'primary.main' }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Show top <Box component="span" sx={{ color: 'primary.light' }}>{topN}</Box> notifications
              </Typography>
            </Box>
            <Slider
              id="slider-top-n"
              value={topN}
              min={5}
              max={50}
              step={5}
              marks={[
                { value: 5,  label: '5'  },
                { value: 10, label: '10' },
                { value: 20, label: '20' },
                { value: 50, label: '50' },
              ]}
              onChange={(_, v) => setTopN(v)}
              sx={{
                color: 'primary.main',
                '& .MuiSlider-mark': { background: 'rgba(108,99,255,0.3)' },
                '& .MuiSlider-markLabel': { fontSize: '0.7rem' },
              }}
            />
          </Grid>

          {/* Type Filter */}
          <Grid item xs={12} sm={3}>
            <FormControl size="small" fullWidth>
              <InputLabel id="priority-type-label">Filter Type</InputLabel>
              <Select
                labelId="priority-type-label"
                id="select-priority-type"
                value={typeFilter}
                label="Filter Type"
                onChange={e => setTypeFilter(e.target.value)}
              >
                {TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>

          {/* Refresh */}
          <Grid item xs={12} sm={3}>
            <Button
              id="btn-priority-refresh"
              variant="contained"
              fullWidth
              startIcon={<RefreshIcon />}
              onClick={load}
              disabled={loading}
            >
              Refresh
            </Button>
          </Grid>
        </Grid>

        {/* Priority Weight Legend */}
        <Divider sx={{ my: 2, borderColor: 'divider' }} />
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>Weight:</Typography>
          {Object.entries(WEIGHTS).map(([type, w]) => (
            <Tooltip key={type} title={`Score = ${w} × (1 / (1 + hoursAgo))`} arrow>
              <Chip
                size="small"
                icon={
                  type === 'Placement' ? <WorkIcon sx={{ fontSize: 14 }} /> :
                  type === 'Result'    ? <AssessmentIcon sx={{ fontSize: 14 }} /> :
                  <EmojiEventsIcon sx={{ fontSize: 14 }} />
                }
                label={`${type} ×${w}`}
                sx={{
                  background: `${TYPE_COLORS[type]}18`,
                  color: TYPE_COLORS[type],
                  border: `1px solid ${TYPE_COLORS[type]}44`,
                  '& .MuiChip-icon': { color: TYPE_COLORS[type] },
                  fontWeight: 600,
                }}
              />
            </Tooltip>
          ))}
          <Typography variant="caption" sx={{ color: 'text.secondary', ml: 'auto' }}>
            Score = weight × 1/(1+hoursAgo)
          </Typography>
        </Box>
      </Paper>

      {/* Type Breakdown */}
      {!loading && prioritized.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap' }}>
          {Object.entries(typeBreakdown).map(([type, count]) => count > 0 && (
            <Chip
              key={type}
              size="small"
              label={`${count} ${type}`}
              sx={{
                background: `${TYPE_COLORS[type]}15`,
                color: TYPE_COLORS[type],
                border: `1px solid ${TYPE_COLORS[type]}33`,
                fontWeight: 600,
              }}
            />
          ))}
        </Box>
      )}

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Notifications List */}
      {loading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={88} sx={{ borderRadius: 2, bgcolor: 'rgba(108,99,255,0.06)' }} />
          ))}
        </Stack>
      ) : prioritized.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <StarIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">No priority notifications found</Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>Try adjusting the filter or increasing N.</Typography>
        </Box>
      ) : (
        <>
          {prioritized.map((n, idx) => (
            <Box key={n.id} sx={{ position: 'relative' }}>
              {/* Rank badge */}
              <Box
                sx={{
                  position: 'absolute', top: 12, right: -8, zIndex: 1,
                  width: 24, height: 24, borderRadius: '50%',
                  background: idx < 3
                    ? 'linear-gradient(135deg, #FFB347, #FF6584)'
                    : 'rgba(108,99,255,0.25)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.65rem', fontWeight: 800, color: '#fff',
                  boxShadow: idx < 3 ? '0 2px 8px rgba(255,179,71,0.4)' : 'none',
                }}
              >
                {idx + 1}
              </Box>
              <NotificationCard
                notification={n}
                onMarkRead={handleMarkRead}
                showScore
              />
            </Box>
          ))}
        </>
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
