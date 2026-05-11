/**
 * Logging Middleware — Campus Notification Platform
 * =====================================================
 * A reusable structured logging middleware built on Winston.
 * 
 * Features:
 *  - Structured JSON log format with timestamp, level, message, and metadata
 *  - Colourised console output for development
 *  - File transports: separate error.log and combined.log
 *  - HTTP request logger middleware (Express-compatible)
 *  - Enforces use of this logger instead of console.log / built-in loggers
 * 
 * Usage:
 *   const logger = require('./logger');
 *   logger.info('Server started', { port: 3000 });
 *   logger.warn('Cache miss', { key: 'notif:student:42' });
 *   logger.error('DB query failed', { query, error: err.message });
 * 
 *   // As Express middleware:
 *   app.use(logger.requestMiddleware);
 */

const winston = require('winston');
const path    = require('path');
const fs      = require('fs');

// ─── Ensure logs directory exists ────────────────────────────────────────────
const LOGS_DIR = path.join(__dirname, 'logs');
if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });

// ─── Custom format ────────────────────────────────────────────────────────────
const { combine, timestamp, printf, colorize, errors, json } = winston.format;

/**
 * Human-readable format for console:
 * [2026-05-11 12:00:00] [INFO] Message | { meta }
 */
const consoleFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length
    ? ` | ${JSON.stringify(meta)}`
    : '';
  return `[${timestamp}] [${level.toUpperCase().padEnd(5)}] ${stack || message}${metaStr}`;
});

/**
 * JSON format for log files (machine-readable, easy to parse/ship to ELK etc.)
 */
const fileFormat = combine(
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  json()
);

// ─── Create Logger ────────────────────────────────────────────────────────────
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',

  transports: [
    // Console — colourised, human-readable
    new winston.transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        errors({ stack: true }),
        consoleFormat
      ),
    }),

    // File — all levels (JSON)
    new winston.transports.File({
      filename: path.join(LOGS_DIR, 'combined.log'),
      format:   fileFormat,
      maxsize:  10 * 1024 * 1024, // 10 MB rotation
      maxFiles: 5,
    }),

    // File — errors only (JSON)
    new winston.transports.File({
      filename: path.join(LOGS_DIR, 'error.log'),
      level:    'error',
      format:   fileFormat,
      maxsize:  5 * 1024 * 1024,
      maxFiles: 3,
    }),
  ],

  // Prevent process crash on unhandled logger errors
  exitOnError: false,
});

// ─── HTTP Request Logger Middleware (Express) ─────────────────────────────────
/**
 * Attach to Express app with:
 *   app.use(logger.requestMiddleware);
 */
logger.requestMiddleware = function (req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const level    = res.statusCode >= 500 ? 'error'
                   : res.statusCode >= 400 ? 'warn'
                   : 'info';

    logger[level]('HTTP Request', {
      method:     req.method,
      url:        req.originalUrl || req.url,
      statusCode: res.statusCode,
      duration:   `${duration}ms`,
      ip:         req.ip || req.socket?.remoteAddress,
      userAgent:  req.headers['user-agent'],
    });
  });

  next();
};

// ─── Utility: log and throw (for critical errors) ─────────────────────────────
logger.fatal = function (message, meta = {}) {
  logger.error(message, { ...meta, fatal: true });
  throw new Error(message);
};

module.exports = logger;
