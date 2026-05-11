import React, { useCallback } from 'react';
import {
  Card, CardContent, CardActionArea, Box, Typography,
  Chip, Tooltip, IconButton,
} from '@mui/material';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import WorkIcon from '@mui/icons-material/Work';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import AssessmentIcon from '@mui/icons-material/Assessment';
import StarIcon from '@mui/icons-material/Star';
import { WEIGHTS } from '../utils/priorityScore';

// ─── Type Config ──────────────────────────────────────────────────────────────
const TYPE_CONFIG = {
  Placement: {
    color:  '#FFB347',
    bg:     'rgba(255,179,71,0.12)',
    icon:   <WorkIcon sx={{ fontSize: 16 }} />,
    label:  'Placement',
  },
  Result: {
    color:  '#00D9A3',
    bg:     'rgba(0,217,163,0.12)',
    icon:   <AssessmentIcon sx={{ fontSize: 16 }} />,
    label:  'Result',
  },
  Event: {
    color:  '#38BDF8',
    bg:     'rgba(56,189,248,0.12)',
    icon:   <EmojiEventsIcon sx={{ fontSize: 16 }} />,
    label:  'Event',
  },
};

function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const diff  = Date.now() - new Date(timestamp).getTime();
  const mins  = Math.floor(diff / 60000);
  const hrs   = Math.floor(mins / 60);
  const days  = Math.floor(hrs / 24);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs  < 24) return `${hrs}h ago`;
  return `${days}d ago`;
}

export default function NotificationCard({ notification, onMarkRead, showScore = false }) {
  const {
    id, type, message, timestamp, isRead = false, score,
  } = notification;

  const config     = TYPE_CONFIG[type] || TYPE_CONFIG.Event;
  const weight     = WEIGHTS[type] || 1;
  const relTime    = formatRelativeTime(timestamp);

  const handleRead = useCallback((e) => {
    e.stopPropagation();
    if (!isRead && onMarkRead) onMarkRead(id);
  }, [id, isRead, onMarkRead]);

  const handleCardClick = useCallback(() => {
    if (!isRead && onMarkRead) onMarkRead(id);
  }, [id, isRead, onMarkRead]);

  return (
    <Card
      id={`notification-card-${id}`}
      sx={{
        mb: 1.5,
        background: isRead
          ? 'rgba(18,18,42,0.5)'
          : 'linear-gradient(135deg, rgba(18,18,42,0.95) 0%, rgba(30,20,60,0.95) 100%)',
        borderColor: isRead ? 'rgba(108,99,255,0.08)' : `${config.color}33`,
        borderLeftWidth: 4,
        borderLeftColor: isRead ? 'rgba(108,99,255,0.2)' : config.color,
        borderLeftStyle: 'solid',
        opacity: isRead ? 0.7 : 1,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      <CardActionArea onClick={handleCardClick} sx={{ borderRadius: 'inherit' }}>
        <CardContent sx={{ p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>

            {/* Type Icon Badge */}
            <Box
              sx={{
                width: 40, height: 40, borderRadius: 2,
                background: config.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, mt: 0.25, color: config.color,
              }}
            >
              {config.icon}
            </Box>

            {/* Content */}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
                <Chip
                  label={type}
                  size="small"
                  icon={config.icon}
                  sx={{
                    background: config.bg,
                    color: config.color,
                    border: `1px solid ${config.color}40`,
                    '& .MuiChip-icon': { color: config.color },
                  }}
                />

                {/* Priority weight stars */}
                {showScore && (
                  <Tooltip title={`Priority weight: ${weight}/3`} arrow>
                    <Box sx={{ display: 'flex', gap: 0.25 }}>
                      {Array.from({ length: weight }).map((_, i) => (
                        <StarIcon key={i} sx={{ fontSize: 12, color: '#FFB347' }} />
                      ))}
                    </Box>
                  </Tooltip>
                )}

                {/* Unread dot */}
                {!isRead && (
                  <FiberManualRecordIcon sx={{ fontSize: 8, color: 'primary.main', ml: 'auto' }} />
                )}
              </Box>

              <Typography
                variant="body1"
                sx={{
                  fontWeight: isRead ? 400 : 600,
                  color: isRead ? 'text.secondary' : 'text.primary',
                  lineHeight: 1.4,
                  wordBreak: 'break-word',
                }}
              >
                {message}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.75 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem' }}>
                  {relTime}
                  {timestamp && (
                    <> · {new Date(timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</>
                  )}
                </Typography>

                {showScore && score != null && (
                  <Tooltip title="Priority score (higher = shown first)" arrow>
                    <Typography variant="caption" sx={{ color: config.color, fontWeight: 600, fontSize: '0.7rem' }}>
                      ⚡ {score.toFixed(4)}
                    </Typography>
                  </Tooltip>
                )}
              </Box>
            </Box>

            {/* Mark-read button */}
            {!isRead && (
              <Tooltip title="Mark as read" arrow>
                <IconButton
                  id={`btn-mark-read-${id}`}
                  size="small"
                  onClick={handleRead}
                  sx={{
                    color: 'text.secondary', flexShrink: 0,
                    '&:hover': { color: 'primary.main', background: 'rgba(108,99,255,0.1)' },
                  }}
                >
                  <DoneAllIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
