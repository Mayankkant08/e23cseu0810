import React, { useState, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import Navbar from './components/Navbar';
import AllNotifications from './pages/AllNotifications';
import PriorityInbox from './pages/PriorityInbox';

export default function App() {
  const [unreadCount, setUnreadCount] = useState(0);

  const handleUnreadChange = useCallback((count) => {
    setUnreadCount(count);
  }, []);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar unreadCount={unreadCount} />
      <Box component="main" sx={{ flex: 1, py: 1 }}>
        <Routes>
          <Route
            path="/"
            element={<AllNotifications onUnreadChange={handleUnreadChange} />}
          />
          <Route
            path="/priority"
            element={<PriorityInbox onUnreadChange={handleUnreadChange} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}
