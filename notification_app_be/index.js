require('dotenv').config();
const axios = require('axios');
const logger = require('./logger');

// ─── Priority Weights ────────────────────────────────────────────────────────
const WEIGHTS = { Placement: 3, Result: 2, Event: 1 };

// ─── Min-Heap Implementation ─────────────────────────────────────────────────
class MinHeap {
  constructor() {
    this.heap = [];
  }

  size() { return this.heap.length; }

  peek() { return this.heap[0] || null; }

  push(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._sinkDown(0);
    }
    return top;
  }

  toSortedArray() {
    return [...this.heap].sort((a, b) => b.score - a.score);
  }

  _bubbleUp(i) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.heap[parent].score <= this.heap[i].score) break;
      [this.heap[parent], this.heap[i]] = [this.heap[i], this.heap[parent]];
      i = parent;
    }
  }

  _sinkDown(i) {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && this.heap[left].score < this.heap[smallest].score) smallest = left;
      if (right < n && this.heap[right].score < this.heap[smallest].score) smallest = right;
      if (smallest === i) break;
      [this.heap[smallest], this.heap[i]] = [this.heap[i], this.heap[smallest]];
      i = smallest;
    }
  }
}

// ─── Priority Score ───────────────────────────────────────────────────────────
function calculateScore(notification) {
  const weight = WEIGHTS[notification.Type] ?? 1;
  const ts = new Date(notification.Timestamp).getTime();
  const hoursAgo = (Date.now() - ts) / (1000 * 60 * 60);
  const recencyFactor = 1 / (1 + hoursAgo);
  return weight * recencyFactor;
}

// ─── Get Top N via Min-Heap (O(n log k)) ─────────────────────────────────────
function getTopN(notifications, n) {
  logger.info('Computing top-N priority notifications', { total: notifications.length, n });

  const heap = new MinHeap();

  for (const notif of notifications) {
    const score = calculateScore(notif);
    const entry = { ...notif, score };

    if (heap.size() < n) {
      heap.push(entry);
    } else if (score > heap.peek().score) {
      heap.pop();
      heap.push(entry);
    }
  }

  logger.info('Top-N heap built', { heapSize: heap.size() });
  return heap.toSortedArray();
}

// ─── Fetch Notifications from API ────────────────────────────────────────────
async function fetchNotifications() {
  const apiKey = process.env.API_KEY;
  const baseUrl = process.env.API_BASE_URL || 'http://4.224.186.213/evaluation-service';

  if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
    logger.warn('API_KEY not set in .env — using mock data for demonstration');
    return getMockNotifications();
  }

  logger.info('Fetching notifications from API', { url: `${baseUrl}/notifications` });

  try {
    const response = await axios.get(`${baseUrl}/notifications`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    const { notifications } = response.data;
    logger.info('Notifications fetched successfully', { count: notifications.length });
    return notifications;
  } catch (err) {
    logger.error('Failed to fetch notifications from API', {
      status: err.response?.status,
      message: err.message,
    });
    logger.warn('Falling back to mock data');
    return getMockNotifications();
  }
}

// ─── Mock Data (fallback when API key is not set) ─────────────────────────────
function getMockNotifications() {
  const now = Date.now();
  return [
    { ID: 'a1', Type: 'Placement', Message: 'Google hiring SDE-I',        Timestamp: new Date(now - 1  * 3600000).toISOString() },
    { ID: 'a2', Type: 'Placement', Message: 'Microsoft hiring interns',   Timestamp: new Date(now - 2  * 3600000).toISOString() },
    { ID: 'a3', Type: 'Result',    Message: 'Mid-sem results declared',   Timestamp: new Date(now - 3  * 3600000).toISOString() },
    { ID: 'a4', Type: 'Event',     Message: 'Farewell party Friday',      Timestamp: new Date(now - 4  * 3600000).toISOString() },
    { ID: 'a5', Type: 'Placement', Message: 'Amazon SDE hiring',          Timestamp: new Date(now - 0.5* 3600000).toISOString() },
    { ID: 'a6', Type: 'Result',    Message: 'End-sem results uploaded',   Timestamp: new Date(now - 10 * 3600000).toISOString() },
    { ID: 'a7', Type: 'Event',     Message: 'Hackathon registration open', Timestamp: new Date(now - 5  * 3600000).toISOString() },
    { ID: 'a8', Type: 'Placement', Message: 'CSX Corporation hiring',     Timestamp: new Date(now - 0.2* 3600000).toISOString() },
    { ID: 'a9', Type: 'Result',    Message: 'Quiz 3 results out',         Timestamp: new Date(now - 1.5* 3600000).toISOString() },
    { ID: 'b1', Type: 'Event',     Message: 'Annual sports day tomorrow', Timestamp: new Date(now - 6  * 3600000).toISOString() },
    { ID: 'b2', Type: 'Placement', Message: 'Infosys walk-in drive',      Timestamp: new Date(now - 8  * 3600000).toISOString() },
    { ID: 'b3', Type: 'Result',    Message: 'Assignment 4 marks published',Timestamp: new Date(now - 12 * 3600000).toISOString() },
  ];
}

// ─── Display Results ──────────────────────────────────────────────────────────
function displayResults(topN) {
  logger.info('=== TOP 10 PRIORITY NOTIFICATIONS ===');
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                        🔔  TOP 10 PRIORITY NOTIFICATIONS                                  ║');
  console.log('╠═══╦═══════════╦══════════════════════════════════════╦══════════════════════╦═════════════╣');
  console.log('║ # ║ Type      ║ Message                              ║ Timestamp            ║ Score       ║');
  console.log('╠═══╬═══════════╬══════════════════════════════════════╬══════════════════════╬═════════════╣');

  topN.forEach((n, idx) => {
    const rank     = String(idx + 1).padEnd(2);
    const type     = (n.Type || n.type || '').padEnd(10);
    const msg      = (n.Message || n.message || '').substring(0, 36).padEnd(36);
    const ts       = (n.Timestamp || n.createdAt || '').substring(0, 19).padEnd(20);
    const score    = (n.score).toFixed(6).padEnd(11);
    console.log(`║ ${rank}║ ${type}║ ${msg}║ ${ts} ║ ${score}║`);
  });

  console.log('╚═══╩═══════════╩══════════════════════════════════════╩══════════════════════╩═════════════╝');
  console.log('\n');

  logger.info('Priority inbox display complete', { displayed: topN.length });
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  logger.info('Stage 6 — Priority Inbox starting');

  try {
    const notifications = await fetchNotifications();

    if (!notifications || notifications.length === 0) {
      logger.warn('No notifications received');
      return;
    }

    logger.info('Total notifications received', { count: notifications.length });

    const top10 = getTopN(notifications, 10);
    displayResults(top10);

    logger.info('Stage 6 — Priority Inbox complete');
  } catch (err) {
    logger.error('Fatal error in main', { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

main();
