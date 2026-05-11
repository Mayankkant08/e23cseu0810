import axios from 'axios';
import { logInfo, logWarn, logError } from '../utils/logger';

const BASE_URL = '/api';
const API_KEY  = import.meta.env.VITE_API_KEY || '';

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
  },
});

// ── Request interceptor — log every outgoing API call ──────────────────────
apiClient.interceptors.request.use((config) => {
  logInfo('api', `${config.method?.toUpperCase()} ${config.url} — params: ${JSON.stringify(config.params || {})}`);
  return config;
});

// ── Response interceptor — log success and errors ──────────────────────────
apiClient.interceptors.response.use(
  (response) => {
    logInfo('api', `Response ${response.status} from ${response.config.url}`);
    return response;
  },
  (error) => {
    const status  = error.response?.status;
    const message = error.response?.data?.message || error.message;
    logError('api', `API error ${status} on ${error.config?.url}: ${message}`);
    return Promise.reject({ status, message, original: error });
  }
);

// ── Mock data fallback ─────────────────────────────────────────────────────
function getMockNotifications(limit = 20, page = 1, type = 'All') {
  const now = Date.now();
  const all = [
    { ID: 'a1', Type: 'Placement', Message: 'Google is hiring for SDE-I roles',            Timestamp: new Date(now - 0.3 * 3600000).toISOString() },
    { ID: 'a2', Type: 'Placement', Message: 'Microsoft internship drive — apply now',       Timestamp: new Date(now - 1   * 3600000).toISOString() },
    { ID: 'a3', Type: 'Placement', Message: 'Amazon SDE hiring — last date today',          Timestamp: new Date(now - 2   * 3600000).toISOString() },
    { ID: 'a4', Type: 'Placement', Message: 'CSX Corporation hiring for backend roles',     Timestamp: new Date(now - 0.1 * 3600000).toISOString() },
    { ID: 'a5', Type: 'Placement', Message: 'Infosys walk-in drive this Saturday',          Timestamp: new Date(now - 8   * 3600000).toISOString() },
    { ID: 'a6', Type: 'Result',    Message: 'Mid-semester results have been declared',      Timestamp: new Date(now - 3   * 3600000).toISOString() },
    { ID: 'a7', Type: 'Result',    Message: 'Quiz 3 marks uploaded to portal',              Timestamp: new Date(now - 1.5 * 3600000).toISOString() },
    { ID: 'a8', Type: 'Result',    Message: 'End-semester results now available',           Timestamp: new Date(now - 10  * 3600000).toISOString() },
    { ID: 'a9', Type: 'Result',    Message: 'Assignment 4 evaluation complete',             Timestamp: new Date(now - 12  * 3600000).toISOString() },
    { ID: 'b1', Type: 'Event',     Message: 'Farewell party for final years — this Friday', Timestamp: new Date(now - 4   * 3600000).toISOString() },
    { ID: 'b2', Type: 'Event',     Message: 'Hackathon registration open until Sunday',     Timestamp: new Date(now - 5   * 3600000).toISOString() },
    { ID: 'b3', Type: 'Event',     Message: 'Annual sports day — tomorrow at 9am',          Timestamp: new Date(now - 6   * 3600000).toISOString() },
    { ID: 'b4', Type: 'Event',     Message: 'Alumni meet — register by Thursday',           Timestamp: new Date(now - 20  * 3600000).toISOString() },
    { ID: 'b5', Type: 'Placement', Message: 'TCS NQT registration now open',                Timestamp: new Date(now - 14  * 3600000).toISOString() },
    { ID: 'b6', Type: 'Result',    Message: 'Practical exam marks released',                Timestamp: new Date(now - 18  * 3600000).toISOString() },
    { ID: 'b7', Type: 'Event',     Message: 'Tech fest — 3 days of events starting Monday', Timestamp: new Date(now - 30  * 3600000).toISOString() },
    { ID: 'b8', Type: 'Placement', Message: 'Wipro NLTH exam scheduled next week',         Timestamp: new Date(now - 22  * 3600000).toISOString() },
    { ID: 'b9', Type: 'Result',    Message: 'Supplementary exam results out',               Timestamp: new Date(now - 48  * 3600000).toISOString() },
    { ID: 'c1', Type: 'Placement', Message: 'Cognizant GenC hiring — apply by Friday',     Timestamp: new Date(now - 36  * 3600000).toISOString() },
    { ID: 'c2', Type: 'Event',     Message: 'Guest lecture on AI — register now',           Timestamp: new Date(now - 7   * 3600000).toISOString() },
  ];
  const filtered = type === 'All' ? all : all.filter(n => n.Type === type);
  const start    = (page - 1) * limit;
  return {
    notifications: filtered.slice(start, start + limit),
    pagination: {
      currentPage: page,
      totalPages:  Math.ceil(filtered.length / limit),
      totalItems:  filtered.length,
      limit,
    },
  };
}

/**
 * Fetch notifications from the evaluation API.
 * Falls back to mock data if API is unreachable.
 */
export async function fetchNotifications({ page = 1, limit = 20, notification_type } = {}) {
  const params = { page, limit };
  if (notification_type && notification_type !== 'All') {
    params.notification_type = notification_type;
  }

  try {
    const response = await apiClient.get('/notifications', { params });
    return response.data;
  } catch (err) {
    logWarn('api', `Notification fetch failed — using mock data. Reason: ${err.message}`);
    return getMockNotifications(limit, page, notification_type || 'All');
  }
}

export default apiClient;
