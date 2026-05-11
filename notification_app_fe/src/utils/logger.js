/**
 * Frontend Logging Middleware
 * ============================
 * Calls the Affordmed evaluation Log API from the browser.
 * Mirrors the backend Log(stack, level, package, message) signature
 * but uses stack="frontend" and frontend-valid package names.
 *
 * Valid packages for frontend: "api" | "component" | "hook" | "page" | "state" | "style"
 * Shared packages:             "auth" | "config" | "middleware" | "utils"
 */

const LOG_API_URL = 'http://4.224.186.213/evaluation-service/logs';

const VALID_LEVELS   = new Set(['debug', 'info', 'warn', 'error', 'fatal']);
const VALID_PACKAGES = new Set([
  'api', 'component', 'hook', 'page', 'state', 'style',
  'auth', 'config', 'middleware', 'utils',
]);

/**
 * Post a log entry to the evaluation API.
 * Fire-and-forget — does not block the UI.
 *
 * @param {'frontend'} stack
 * @param {'debug'|'info'|'warn'|'error'|'fatal'} level
 * @param {string} pkg
 * @param {string} message
 */
export async function Log(stack, level, pkg, message) {
  if (!VALID_LEVELS.has(level)) {
    console.warn(`[Logger] Invalid level: "${level}"`);
    return null;
  }
  if (!VALID_PACKAGES.has(pkg)) {
    console.warn(`[Logger] Invalid package: "${pkg}"`);
    return null;
  }

  const token = import.meta.env.VITE_API_KEY;

  // Always print to browser console for dev visibility
  const ts = new Date().toISOString();
  const prefix = `[${ts}] [${level.toUpperCase()}] [${stack}/${pkg}]`;
  if (level === 'error' || level === 'fatal') console.error(prefix, message);
  else if (level === 'warn')                  console.warn(prefix, message);
  else                                        console.info(prefix, message);

  if (!token) return null;

  try {
    const res = await fetch(LOG_API_URL, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        Authorization:   `Bearer ${token}`,
      },
      body: JSON.stringify({ stack, level, package: pkg, message }),
    });
    if (!res.ok) {
      console.warn(`[Logger] API responded with ${res.status}`);
      return null;
    }
    return await res.json(); // { logID, message }
  } catch (err) {
    console.warn('[Logger] Failed to post log:', err.message);
    return null;
  }
}

// ── Convenience wrappers (all use stack="frontend") ──────────────────────────
export const logDebug = (pkg, msg) => Log('frontend', 'debug', pkg, msg);
export const logInfo  = (pkg, msg) => Log('frontend', 'info',  pkg, msg);
export const logWarn  = (pkg, msg) => Log('frontend', 'warn',  pkg, msg);
export const logError = (pkg, msg) => Log('frontend', 'error', pkg, msg);
export const logFatal = (pkg, msg) => Log('frontend', 'fatal', pkg, msg);
