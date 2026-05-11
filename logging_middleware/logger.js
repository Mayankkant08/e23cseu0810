/**
 * Logging Middleware — Campus Notification Platform
 * ====================================================
 * Reusable Log function that posts structured log entries
 * to the Affordmed evaluation log API on every call.
 *
 * Signature: Log(stack, level, package, message)
 *
 * Valid values:
 *   stack:   "backend" | "frontend"
 *   level:   "debug" | "info" | "warn" | "error" | "fatal"
 *   package (backend):  "cache" | "controller" | "cron_job" | "db" |
 *                       "domain" | "handler" | "repository" | "route" | "service"
 *   package (frontend): "api" | "component" | "hook" | "page" | "state" | "style"
 *   package (shared):   "auth" | "config" | "middleware" | "utils"
 *
 * Usage:
 *   const { Log } = require('./logger');
 *   await Log("backend", "info", "handler", "Fetched notifications for student 1042");
 */

'use strict';

require('dotenv').config();
const axios = require('axios');

const LOG_API_URL = 'http://4.224.186.213/evaluation-service/logs';

const VALID_STACKS   = new Set(['backend', 'frontend']);
const VALID_LEVELS   = new Set(['debug', 'info', 'warn', 'error', 'fatal']);
const VALID_PACKAGES = new Set([
  // backend
  'cache', 'controller', 'cron_job', 'db', 'domain',
  'handler', 'repository', 'route', 'service',
  // frontend
  'api', 'component', 'hook', 'page', 'state', 'style',
  // shared
  'auth', 'config', 'middleware', 'utils',
]);

/**
 * Posts a log entry to the evaluation log API.
 *
 * @param {string} stack   - "backend" or "frontend"
 * @param {string} level   - "debug" | "info" | "warn" | "error" | "fatal"
 * @param {string} pkg     - Package name (see valid values above)
 * @param {string} message - Descriptive log message
 * @returns {Promise<{logID: string, message: string} | null>}
 */
async function Log(stack, level, pkg, message) {
  // ── Validate inputs ──────────────────────────────────────────────────────
  if (!VALID_STACKS.has(stack)) {
    process.stderr.write(`[Logger] Invalid stack: "${stack}". Must be one of: ${[...VALID_STACKS].join(', ')}\n`);
    return null;
  }
  if (!VALID_LEVELS.has(level)) {
    process.stderr.write(`[Logger] Invalid level: "${level}". Must be one of: ${[...VALID_LEVELS].join(', ')}\n`);
    return null;
  }
  if (!VALID_PACKAGES.has(pkg)) {
    process.stderr.write(`[Logger] Invalid package: "${pkg}". See docs for valid package names.\n`);
    return null;
  }

  const token = process.env.API_KEY;
  if (!token) {
    process.stderr.write('[Logger] API_KEY not set in environment. Cannot post log.\n');
    return null;
  }

  // ── Print to stdout for local visibility ──────────────────────────────────
  const ts = new Date().toISOString();
  process.stdout.write(`[${ts}] [${level.toUpperCase().padEnd(5)}] [${stack}/${pkg}] ${message}\n`);

  // ── POST to evaluation log API ────────────────────────────────────────────
  try {
    const response = await axios.post(
      LOG_API_URL,
      { stack, level, package: pkg, message },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 8000,
      }
    );
    return response.data; // { logID, message }
  } catch (err) {
    const status = err.response?.status;
    const detail = err.response?.data?.message || err.message;
    process.stderr.write(`[Logger] Failed to post log to API (${status}): ${detail}\n`);
    return null;
  }
}

// ── Convenience wrappers ─────────────────────────────────────────────────────
const debug = (pkg, msg) => Log('backend', 'debug', pkg, msg);
const info  = (pkg, msg) => Log('backend', 'info',  pkg, msg);
const warn  = (pkg, msg) => Log('backend', 'warn',  pkg, msg);
const error = (pkg, msg) => Log('backend', 'error', pkg, msg);
const fatal = (pkg, msg) => Log('backend', 'fatal', pkg, msg);

module.exports = { Log, debug, info, warn, error, fatal };
