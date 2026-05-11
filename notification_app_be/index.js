require('dotenv').config();
const axios  = require('axios');
const { Log } = require('../logging_middleware/logger');

// ─── Priority Weights ────────────────────────────────────────────────────────
const WEIGHTS = { Placement: 3, Result: 2, Event: 1 };

// ─── Min-Heap Implementation ─────────────────────────────────────────────────
class MinHeap {
  constructor() { this.heap = []; }
  size()  { return this.heap.length; }
  peek()  { return this.heap[0] || null; }

  push(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    const top  = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) { this.heap[0] = last; this._sinkDown(0); }
    return top;
  }

  toSortedArray() {
    return [...this.heap].sort((a, b) => b.score - a.score);
  }

  _bubbleUp(i) {
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (this.heap[p].score <= this.heap[i].score) break;
      [this.heap[p], this.heap[i]] = [this.heap[i], this.heap[p]];
      i = p;
    }
  }

  _sinkDown(i) {
    const n = this.heap.length;
    while (true) {
      let s = i, l = 2*i+1, r = 2*i+2;
      if (l < n && this.heap[l].score < this.heap[s].score) s = l;
      if (r < n && this.heap[r].score < this.heap[s].score) s = r;
      if (s === i) break;
      [this.heap[s], this.heap[i]] = [this.heap[i], this.heap[s]];
      i = s;
    }
  }
}

// ─── Priority Score ───────────────────────────────────────────────────────────
function calculateScore(notification) {
  const weight     = WEIGHTS[notification.Type] ?? 1;
  const ts         = new Date(notification.Timestamp).getTime();
  const hoursAgo   = (Date.now() - ts) / (1000 * 60 * 60);
  const recency    = 1 / (1 + Math.max(0, hoursAgo));
  return weight * recency;
}

// ─── Get Top N via Min-Heap O(n log k) ───────────────────────────────────────
async function getTopN(notifications, n) {
  await Log('backend', 'info', 'service', `Computing top-${n} priority notifications from ${notifications.length} total`);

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

  await Log('backend', 'debug', 'service', `Min-heap built with ${heap.size()} entries`);
  return heap.toSortedArray();
}

// ─── Fetch Notifications from API ────────────────────────────────────────────
async function fetchNotifications() {
  const token   = process.env.API_KEY;
  const baseUrl = process.env.API_BASE_URL || 'http://4.224.186.213/evaluation-service';

  await Log('backend', 'info', 'handler', `Fetching notifications from ${baseUrl}/notifications`);

  if (!token) {
    await Log('backend', 'warn', 'config', 'API_KEY not set — using mock data for demonstration');
    return getMockNotifications();
  }

  try {
    const response = await axios.get(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      timeout: 10000,
    });

    const { notifications } = response.data;
    await Log('backend', 'info', 'handler', `Successfully fetched ${notifications.length} notifications from API`);
    return notifications;
  } catch (err) {
    await Log('backend', 'error', 'handler', `API call failed — status: ${err.response?.status}, message: ${err.message}`);
    await Log('backend', 'warn', 'service', 'Falling back to mock notification data');
    return getMockNotifications();
  }
}

// ─── Mock Data (fallback) ─────────────────────────────────────────────────────
function getMockNotifications() {
  const now = Date.now();
  return [
    { ID: 'a1', Type: 'Placement', Message: 'Google hiring SDE-I',          Timestamp: new Date(now - 1  * 3600000).toISOString() },
    { ID: 'a2', Type: 'Placement', Message: 'Microsoft hiring interns',      Timestamp: new Date(now - 2  * 3600000).toISOString() },
    { ID: 'a3', Type: 'Result',    Message: 'Mid-sem results declared',      Timestamp: new Date(now - 3  * 3600000).toISOString() },
    { ID: 'a4', Type: 'Event',     Message: 'Farewell party Friday',         Timestamp: new Date(now - 4  * 3600000).toISOString() },
    { ID: 'a5', Type: 'Placement', Message: 'Amazon SDE hiring',             Timestamp: new Date(now - 0.5* 3600000).toISOString() },
    { ID: 'a6', Type: 'Result',    Message: 'End-sem results uploaded',      Timestamp: new Date(now - 10 * 3600000).toISOString() },
    { ID: 'a7', Type: 'Event',     Message: 'Hackathon registration open',   Timestamp: new Date(now - 5  * 3600000).toISOString() },
    { ID: 'a8', Type: 'Placement', Message: 'CSX Corporation hiring',        Timestamp: new Date(now - 0.2* 3600000).toISOString() },
    { ID: 'a9', Type: 'Result',    Message: 'Quiz 3 results out',            Timestamp: new Date(now - 1.5* 3600000).toISOString() },
    { ID: 'b1', Type: 'Event',     Message: 'Annual sports day tomorrow',    Timestamp: new Date(now - 6  * 3600000).toISOString() },
    { ID: 'b2', Type: 'Placement', Message: 'Infosys walk-in drive',         Timestamp: new Date(now - 8  * 3600000).toISOString() },
    { ID: 'b3', Type: 'Result',    Message: 'Assignment 4 marks published',  Timestamp: new Date(now - 12 * 3600000).toISOString() },
  ];
}

// ─── Display Results ──────────────────────────────────────────────────────────
function displayResults(topN) {
  process.stdout.write('\n');
  process.stdout.write('╔════════════════════════════════════════════════════════════════════════════════════════════╗\n');
  process.stdout.write('║                        🔔  TOP 10 PRIORITY NOTIFICATIONS                                  ║\n');
  process.stdout.write('╠═══╦═══════════╦══════════════════════════════════════╦══════════════════════╦═════════════╣\n');
  process.stdout.write('║ # ║ Type      ║ Message                              ║ Timestamp            ║ Score       ║\n');
  process.stdout.write('╠═══╬═══════════╬══════════════════════════════════════╬══════════════════════╬═════════════╣\n');

  topN.forEach((n, idx) => {
    const rank  = String(idx + 1).padEnd(2);
    const type  = (n.Type || '').padEnd(10);
    const msg   = (n.Message || '').substring(0, 36).padEnd(36);
    const ts    = (n.Timestamp || '').substring(0, 19).padEnd(20);
    const score = n.score.toFixed(6).padEnd(11);
    process.stdout.write(`║ ${rank}║ ${type}║ ${msg}║ ${ts} ║ ${score}║\n`);
  });

  process.stdout.write('╚═══╩═══════════╩══════════════════════════════════════╩══════════════════════╩═════════════╝\n');
  process.stdout.write('\n');
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  await Log('backend', 'info', 'handler', 'Stage 6 — Priority Inbox service starting');

  try {
    const notifications = await fetchNotifications();

    if (!notifications || notifications.length === 0) {
      await Log('backend', 'warn', 'service', 'No notifications received from API');
      return;
    }

    await Log('backend', 'info', 'service', `Processing ${notifications.length} notifications for priority ranking`);

    const top10 = await getTopN(notifications, 10);
    displayResults(top10);

    await Log('backend', 'info', 'handler', `Priority Inbox complete — displayed top ${top10.length} notifications`);
  } catch (err) {
    await Log('backend', 'fatal', 'handler', `Unhandled error in main: ${err.message}`);
    process.exit(1);
  }
}

main();
