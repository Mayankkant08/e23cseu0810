# Logging Middleware

A reusable structured logging middleware for the Campus Notification Platform, built on **Winston**.

## Features
- Structured JSON logs (file) + colourised human-readable output (console)
- HTTP request logger middleware (Express-compatible)
- Separate `error.log` and `combined.log` with automatic file rotation (10 MB)
- `logger.fatal()` — logs and throws for critical errors
- Configurable log level via `LOG_LEVEL` environment variable

## Usage

```javascript
const logger = require('./logger');

logger.info('Server started', { port: 3000 });
logger.warn('Cache miss', { key: 'notif:student:42' });
logger.error('DB query failed', { error: err.message });

// As Express middleware
app.use(logger.requestMiddleware);
```

## Setup
```bash
npm install
node test-logger.js   # verify it works
```

## Log Levels
`error` → `warn` → `info` → `debug`

Set via: `LOG_LEVEL=debug node your-app.js`
