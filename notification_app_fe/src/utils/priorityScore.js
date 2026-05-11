// Priority weights per notification type
export const WEIGHTS = { Placement: 3, Result: 2, Event: 1 };

/**
 * Calculate priority score for a notification.
 * score = weight(type) × recencyFactor
 * recencyFactor = 1 / (1 + hoursAgo)  [hyperbolic decay]
 */
export function calculateScore(notification) {
  const type   = notification.Type || notification.type || 'Event';
  const weight = WEIGHTS[type] ?? 1;

  const rawTs  = notification.Timestamp || notification.createdAt || notification.timestamp;
  const ts     = new Date(rawTs).getTime();
  const hoursAgo = (Date.now() - ts) / (1000 * 60 * 60);
  const recencyFactor = 1 / (1 + Math.max(0, hoursAgo));

  return weight * recencyFactor;
}

// ─── Min-Heap ───────────────────────────────────────────────────────────────
class MinHeap {
  constructor() { this.heap = []; }
  size()  { return this.heap.length; }
  peek()  { return this.heap[0] ?? null; }

  push(item) {
    this.heap.push(item);
    this._up(this.heap.length - 1);
  }

  pop() {
    const top  = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) { this.heap[0] = last; this._down(0); }
    return top;
  }

  _up(i) {
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (this.heap[p].score <= this.heap[i].score) break;
      [this.heap[p], this.heap[i]] = [this.heap[i], this.heap[p]];
      i = p;
    }
  }

  _down(i) {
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

  toSortedArray() {
    return [...this.heap].sort((a, b) => b.score - a.score);
  }
}

/**
 * Get top N notifications by priority score using a min-heap (O(n log k)).
 */
export function getTopN(notifications, n) {
  const heap = new MinHeap();
  for (const notif of notifications) {
    const score = calculateScore(notif);
    const entry = { ...notif, score };
    if (heap.size() < n) {
      heap.push(entry);
    } else if (heap.peek() && score > heap.peek().score) {
      heap.pop();
      heap.push(entry);
    }
  }
  return heap.toSortedArray();
}

/**
 * Normalise notification shape (API can return different field names).
 */
export function normaliseNotification(n) {
  return {
    id:        n.ID        || n.id,
    type:      n.Type      || n.type,
    message:   n.Message   || n.message,
    timestamp: n.Timestamp || n.createdAt || n.timestamp,
    isRead:    n.isRead    ?? false,
    score:     n.score     ?? 0,
  };
}
