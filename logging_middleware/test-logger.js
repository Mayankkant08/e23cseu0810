/**
 * Test script to verify the logging middleware works correctly.
 * Run: node test-logger.js
 */
const logger = require('./logger');

logger.info('Logging middleware initialised successfully');
logger.info('Student fetched notifications', { studentId: 1042, count: 15 });
logger.warn('Cache miss — falling back to DB', { key: 'notif:student:1042:page:1' });
logger.error('Email delivery failed', { studentId: 205, attempt: 3, error: 'SMTP timeout' });
logger.debug('Priority score computed', { notificationId: 'abc-123', score: 2.7215, type: 'Placement' });

// HTTP middleware demo (simulated)
const mockReq = {
  method: 'GET',
  originalUrl: '/api/v1/notifications?page=1&limit=20',
  ip: '127.0.0.1',
  headers: { 'user-agent': 'Mozilla/5.0' },
};
const mockRes = {
  statusCode: 200,
  on(event, cb) { if (event === 'finish') cb(); },
};
logger.requestMiddleware(mockReq, mockRes, () => {});

console.log('\nCheck logs/ directory for combined.log and error.log output.');
