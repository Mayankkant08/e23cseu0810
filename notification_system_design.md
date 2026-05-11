# Stage 1

## Campus Notification Platform — REST API Design

### Core Actions
The notification platform supports:
1. List notifications (paginated, filtered)
2. Get a single notification
3. Mark a notification as read
4. Mark all notifications as read
5. Get unread count
6. Delete a notification
7. Create a notification (Admin)
8. Real-time notification stream

---

### Base URL
```
https://api.campusnotify.io/v1
```

### Common Headers
```
Authorization: Bearer <token>
Content-Type: application/json
Accept: application/json
```

---

### Endpoints

#### 1. List Notifications
**GET** `/notifications`

**Query Parameters**

| Parameter         | Type    | Required | Default | Description                          |
|-------------------|---------|----------|---------|--------------------------------------|
| page              | integer | No       | 1       | Page number                          |
| limit             | integer | No       | 20      | Items per page (max 100)             |
| notification_type | string  | No       | —       | Filter: `Event`, `Result`, `Placement` |
| is_read           | boolean | No       | —       | Filter by read status                |
| sort              | string  | No       | desc    | Sort direction: `asc` / `desc`       |

**Request**
```http
GET /notifications?page=1&limit=20&notification_type=Placement HTTP/1.1
Host: api.campusnotify.io
Authorization: Bearer eyJhbGc...
Accept: application/json
```

**Response 200**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
        "type": "Placement",
        "message": "CSX Corporation is hiring for SDE-I roles",
        "isRead": false,
        "createdAt": "2026-04-22T17:51:18Z",
        "readAt": null,
        "metadata": { "company": "CSX Corporation", "deadline": "2026-04-30T00:00:00Z" }
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 10,
      "totalItems": 200,
      "limit": 20,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

**Response 401**
```json
{ "success": false, "error": { "code": "UNAUTHORIZED", "message": "Invalid or expired token" } }
```

---

#### 2. Get Single Notification
**GET** `/notifications/:id`

**Request**
```http
GET /notifications/d146095a-0d86-4a34-9e69-3900a14576bc HTTP/1.1
Authorization: Bearer eyJhbGc...
```

**Response 200**
```json
{
  "success": true,
  "data": {
    "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
    "type": "Placement",
    "message": "CSX Corporation is hiring for SDE-I roles",
    "isRead": false,
    "createdAt": "2026-04-22T17:51:18Z",
    "readAt": null,
    "metadata": { "company": "CSX Corporation" }
  }
}
```

**Response 404**
```json
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Notification not found" } }
```

---

#### 3. Mark Notification as Read
**PATCH** `/notifications/:id/read`

**Request**
```http
PATCH /notifications/d146095a-0d86-4a34-9e69-3900a14576bc/read HTTP/1.1
Authorization: Bearer eyJhbGc...
```

**Response 200**
```json
{
  "success": true,
  "data": { "id": "d146095a-0d86-4a34-9e69-3900a14576bc", "isRead": true, "readAt": "2026-04-22T18:00:00Z" }
}
```

---

#### 4. Mark All Notifications as Read
**PATCH** `/notifications/read-all`

**Request**
```http
PATCH /notifications/read-all HTTP/1.1
Authorization: Bearer eyJhbGc...
```

**Response 200**
```json
{ "success": true, "data": { "updatedCount": 15 } }
```

---

#### 5. Get Unread Count
**GET** `/notifications/unread-count`

**Response 200**
```json
{
  "success": true,
  "data": {
    "unreadCount": 15,
    "breakdown": { "Placement": 5, "Event": 6, "Result": 4 }
  }
}
```

---

#### 6. Delete Notification
**DELETE** `/notifications/:id`

**Response 200**
```json
{ "success": true, "data": { "message": "Notification deleted successfully" } }
```

---

#### 7. Create Notification (Admin)
**POST** `/notifications`

**Request Body**
```json
{
  "type": "Placement",
  "message": "Google is hiring for SDE roles",
  "targetStudentIds": ["all"],
  "metadata": { "company": "Google", "deadline": "2026-05-15T00:00:00Z" }
}
```

**Response 201**
```json
{
  "success": true,
  "data": { "notificationId": "new-uuid", "studentsNotified": 50000, "status": "queued" }
}
```

---

### Real-Time Notification Mechanism

#### Primary: WebSocket
Connect to `wss://api.campusnotify.io/v1/ws?token=<bearer_token>`

Server → Client push:
```json
{ "event": "new_notification", "data": { "id": "uuid", "type": "Placement", "message": "New opportunity", "createdAt": "2026-04-22T17:51:18Z" } }
```

#### Fallback: Server-Sent Events (SSE)
`GET /notifications/stream` — for environments where WebSocket is blocked by firewalls.

| Feature         | WebSocket     | SSE                    |
|-----------------|---------------|------------------------|
| Direction       | Bidirectional | Server → Client only   |
| Auto-reconnect  | Manual        | Built-in               |
| Firewall safe   | Sometimes no  | Yes (HTTP)             |
| Browser support | Excellent     | Excellent (not IE)     |

WebSocket is preferred for full-duplex control (ping/pong, subscribe events). SSE is the fallback for restricted networks.

---

---

# Stage 2

## Persistent Storage

### Database Choice: PostgreSQL

| Criterion         | Why PostgreSQL                                                                                   |
|-------------------|-------------------------------------------------------------------------------------------------|
| ACID compliance   | Guarantees no duplicate or lost notifications during bulk inserts                               |
| JSONB support     | Stores flexible `metadata` (company name, deadline, etc.) without schema migrations             |
| Table partitioning| Native range/list partitioning by `created_at` — essential at 5M+ rows                         |
| Full-text search  | `pg_trgm` + GIN indexes enable fast message search                                             |
| Read replicas     | Streaming replication for read scalability                                                      |
| Open source       | No licensing cost; mature ecosystem (PgBouncer, pgBackRest, pg_partman)                        |

---

### Schema

```sql
-- Enum
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

-- Students
CREATE TABLE students (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(255)        NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  enrollment_no VARCHAR(50) UNIQUE  NOT NULL,
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- Notification content (immutable, shared across students)
CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type       notification_type NOT NULL,
  message    TEXT              NOT NULL,
  metadata   JSONB,
  created_at TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  created_by INTEGER REFERENCES students(id)
);

-- Per-student read state
CREATE TABLE student_notifications (
  id              BIGSERIAL PRIMARY KEY,
  student_id      INTEGER     NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  notification_id UUID        NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  is_read         BOOLEAN     NOT NULL DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, notification_id)
) PARTITION BY RANGE (created_at);

-- Monthly partitions (automate with pg_partman in production)
CREATE TABLE student_notifications_2026_04
  PARTITION OF student_notifications
  FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');

CREATE TABLE student_notifications_2026_05
  PARTITION OF student_notifications
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');

-- Indexes
CREATE INDEX idx_sn_student_unread  ON student_notifications(student_id, created_at DESC) WHERE is_read = FALSE;
CREATE INDEX idx_sn_student_all     ON student_notifications(student_id, created_at DESC);
CREATE INDEX idx_notif_type_created ON notifications(type, created_at DESC);
CREATE INDEX idx_notif_message_fts  ON notifications USING GIN (to_tsvector('english', message));
```

---

### Scalability Problems and Solutions

| Problem                                    | Solution                                                                                |
|--------------------------------------------|-----------------------------------------------------------------------------------------|
| `student_notifications` bloat (50M+ rows)  | Range partitioning by month; archive old partitions to cold storage                    |
| Slow `COUNT(*)` for unread badges          | Redis counter per student, incremented on insert, decremented on read                  |
| Write storm during bulk notify (50K inserts)| Batch `INSERT` with `unnest()` + connection pooling via PgBouncer                      |
| Hot read replica lag                       | Route reads to replicas; use `synchronous_commit = off` for notification inserts        |
| Index bloat                                | Scheduled `VACUUM ANALYZE`; partial indexes (`WHERE is_read = FALSE`) stay small       |

---

### SQL Queries (matching Stage 1 endpoints)

**List notifications (paginated + filtered by type)**
```sql
SELECT n.id, n.type, n.message, n.metadata, n.created_at, sn.is_read, sn.read_at
FROM student_notifications sn
JOIN notifications n ON n.id = sn.notification_id
WHERE sn.student_id = $1
  AND ($2::notification_type IS NULL OR n.type = $2)
ORDER BY n.created_at DESC
LIMIT $3 OFFSET $4;
```

**Get single notification**
```sql
SELECT n.id, n.type, n.message, n.metadata, n.created_at, sn.is_read, sn.read_at
FROM student_notifications sn
JOIN notifications n ON n.id = sn.notification_id
WHERE sn.student_id = $1 AND n.id = $2;
```

**Mark as read**
```sql
UPDATE student_notifications
SET is_read = TRUE, read_at = NOW()
WHERE student_id = $1 AND notification_id = $2;
```

**Mark all as read**
```sql
UPDATE student_notifications
SET is_read = TRUE, read_at = NOW()
WHERE student_id = $1 AND is_read = FALSE
RETURNING id;
```

**Unread count**
```sql
SELECT COUNT(*) AS unread_count,
       n.type,
       COUNT(*) FILTER (WHERE n.type = 'Placement') AS placement_count,
       COUNT(*) FILTER (WHERE n.type = 'Event')     AS event_count,
       COUNT(*) FILTER (WHERE n.type = 'Result')    AS result_count
FROM student_notifications sn
JOIN notifications n ON n.id = sn.notification_id
WHERE sn.student_id = $1 AND sn.is_read = FALSE
GROUP BY ROLLUP(n.type);
```

**Batch insert (bulk notify)**
```sql
INSERT INTO student_notifications (student_id, notification_id)
SELECT unnest($1::int[]), $2::uuid
ON CONFLICT (student_id, notification_id) DO NOTHING;
```

---

---

# Stage 3

## Query Analysis and Optimization

### Original Query
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

### Is This Query Accurate?
**Partially.** Functionally it returns correct rows, but it has several correctness and design issues:
1. `SELECT *` fetches all columns including potentially large `metadata` JSONB fields — wasteful.
2. `ORDER BY createdAt ASC` returns oldest notifications first. For a typical notification UI, users expect **newest first** (`DESC`).
3. Assumes notifications and student state are in a single table — in a properly normalized schema (as defined in Stage 2) the query would span `student_notifications` and `notifications`.

### Why Is It Slow?

With 50,000 students and 5,000,000 notifications, the query is slow because:

1. **No composite index on `(studentID, isRead, createdAt)`** — PostgreSQL falls back to a sequential scan of the entire table (5M rows), checking every row for the WHERE condition.
2. **`SELECT *`** — Fetches every column, including large JSONB. More data = more I/O = slower.
3. **Sorting after filtering** — Without an index that covers the sort, PostgreSQL must sort the filtered result set in memory or on disk.

**Estimated cost (before fix):** Sequential scan on 5M rows → ~500K–1M page reads → several seconds latency.

---

### Fix

**Step 1 — Create a partial composite index:**
```sql
CREATE INDEX idx_student_unread_notifications
ON student_notifications(student_id, created_at DESC)
WHERE is_read = FALSE;
```
A partial index (`WHERE is_read = FALSE`) stays small because read notifications are excluded — typically only a fraction of all rows are unread.

**Step 2 — Rewrite the query with explicit columns and corrected sort:**
```sql
SELECT
  n.id,
  n.type,
  n.message,
  n.created_at,
  sn.read_at
FROM student_notifications sn
JOIN notifications n ON n.id = sn.notification_id
WHERE sn.student_id = 1042
  AND sn.is_read = FALSE
ORDER BY n.created_at DESC;
```

**Estimated cost (after fix):** Index scan on ~50–200 unread rows for this student → 1–5 page reads → sub-millisecond latency.

---

### "Index Every Column" — Is This Good Advice?

**No.** This advice is harmful. Reasons:

| Issue                   | Explanation                                                                                      |
|-------------------------|--------------------------------------------------------------------------------------------------|
| Write amplification     | Every `INSERT`/`UPDATE`/`DELETE` must update all indexes → significantly slower writes          |
| Index bloat             | Disk usage grows proportionally with each added index                                           |
| Query planner confusion | Too many indexes cause the planner to spend more time choosing, and may pick suboptimal paths   |
| Unused indexes          | Columns with low cardinality (e.g., boolean `is_read`) are inefficient as standalone indexes    |

**Best practice:** Index only columns used in `WHERE`, `JOIN`, and `ORDER BY` clauses of your actual queries. Use partial indexes and composite indexes strategically.

---

### Query: Students Who Received a Placement Notification in the Last 7 Days

```sql
SELECT DISTINCT s.id, s.name, s.email, s.enrollment_no
FROM students s
JOIN student_notifications sn ON sn.student_id = s.id
JOIN notifications n ON n.id = sn.notification_id
WHERE n.type = 'Placement'
  AND n.created_at >= NOW() - INTERVAL '7 days'
ORDER BY s.name;
```

This leverages the `idx_notif_type_created` index on `notifications(type, created_at DESC)` defined in Stage 2.

---

---

# Stage 4

## Caching and Performance Strategy

### Problem
Fetching notifications on every page load creates O(users × page_loads) DB queries, overwhelming the database.

---

### Strategies

#### 1. Redis Cache (Server-Side, TTL-based)
Cache the notification list per student per filter combination.

```
Key:   notif:student:{studentId}:page:{page}:type:{type}
Value: JSON-serialised notification list
TTL:   30–60 seconds
```

On write (new notification / mark-read), **invalidate** or **update** the relevant Redis key.

| Tradeoff | Detail |
|----------|--------|
| ✅ Eliminates repeated DB reads | Most students see the same cached page |
| ✅ Sub-millisecond reads | Redis is in-memory |
| ⚠️ Stale data risk | Notifications may be up to TTL seconds stale |
| ⚠️ Cache invalidation complexity | Must invalidate on every write (mark-read, new notification) |
| ⚠️ Memory cost | 50,000 students × multiple cache keys = significant RAM |

---

#### 2. HTTP Cache-Control / ETags
Return `ETag` (hash of notification list) in GET responses. Client sends `If-None-Match` on subsequent requests; server returns `304 Not Modified` if unchanged — no body transferred.

| Tradeoff | Detail |
|----------|--------|
| ✅ Reduces bandwidth | No body on cache hit |
| ✅ Zero infrastructure cost | No Redis needed |
| ⚠️ Still hits server | Server must compute ETag (still a DB read) |
| ⚠️ Not suitable for real-time | A `304` doesn't push new notifications |

---

#### 3. Cursor-Based Pagination
Replace page-number pagination with cursor (`last_seen_id`). Avoids expensive `OFFSET` scans.

```sql
SELECT ... FROM student_notifications
WHERE student_id = $1 AND created_at < $cursor
ORDER BY created_at DESC LIMIT 20;
```

| Tradeoff | Detail |
|----------|--------|
| ✅ Consistent performance at any depth | No `OFFSET` = no full scan |
| ✅ Works well with infinite scroll | Natural for mobile UX |
| ⚠️ No random page jumping | Cannot jump to "page 5" |

---

#### 4. WebSocket Push (Eliminate Polling)
Instead of fetching on every page load, push only **delta changes** (new notifications) via WebSocket. Client maintains local state.

| Tradeoff | Detail |
|----------|--------|
| ✅ Near-zero DB load for reads | Only writes trigger DB operations |
| ✅ Instant UX | Notifications appear in real time |
| ⚠️ Connection overhead | 50,000 concurrent WebSocket connections need horizontal scaling (Redis pub/sub or NATS) |
| ⚠️ Reconnection complexity | Mobile networks drop connections frequently |

---

#### 5. Unread Count in Redis (Avoid COUNT Queries)
Maintain a Redis counter per student:
- `INCR notif:unread:{studentId}` on new notification
- `DECR notif:unread:{studentId}` on mark-read

| Tradeoff | Detail |
|----------|--------|
| ✅ O(1) unread count reads | No DB query for badge number |
| ⚠️ Counter drift on crashes | Must re-sync counter from DB periodically |

---

### Recommended Combined Approach
1. Redis for notification list cache (TTL 30s, invalidated on writes)
2. Redis counters for unread badges
3. WebSocket for real-time push
4. Cursor-based pagination for list APIs

---

---

# Stage 5

## Bulk Notification Redesign

### Original Pseudocode
```
function notify_all(student_ids: array, message: string):
    for student_id in student_ids:
        send_email(student_id, message)   # calls Email API
        save_to_db(student_id, message)   # DB insert
        push_to_app(student_id, message)  # WebSocket push
```

---

### Observed Shortcomings

| Issue | Impact |
|-------|--------|
| Synchronous loop over 50,000 students | Takes minutes; blocks the process |
| No retry on `send_email` failure | 200 failed emails are permanently lost |
| Email + DB in same loop iteration | One failure aborts both for that student |
| Sequential DB inserts | 50,000 round-trips vs. one batch insert |
| No idempotency | Re-running after failure causes duplicates |
| No progress tracking | Cannot know how far the job got |

---

### What Happened With 200 Failed Emails?

The synchronous implementation has no Dead Letter Queue (DLQ). Failed students are silently skipped and never retried. The logs show the failure, but there is no mechanism to replay those 200.

---

### Redesigned Architecture

```
HR clicks "Notify All"
        │
        ▼
[API Handler] ─── batch INSERT into notifications + student_notifications (single query)
        │
        ▼
[Message Queue] ─── one job per student (or chunked: 500 students/job)
        │                   (BullMQ / RabbitMQ)
        ├──► [Email Worker] ─── send_email() with retry (3 attempts, exponential backoff)
        │                         on final failure → push to Dead Letter Queue (DLQ)
        └──► [Push Worker]  ─── push_to_app() via WebSocket / FCM
```

---

### Should DB Save and Email Happen Together?

**No — they must be decoupled.**

- The **DB write is authoritative** — it defines whether a student received the notification.
- The **email is a delivery channel** — it is eventually consistent and can fail/retry without affecting the source of truth.
- Coupling them means: if the email API is down, the notification is not saved to DB either — students lose their notification permanently.

---

### Revised Pseudocode

```python
function notify_all(student_ids: array, message: string, notification_type: string) -> job_id:
    # 1. Create notification record
    notification_id = generate_uuid()
    
    # 2. Batch insert all student_notifications in ONE query (no loop)
    batch_insert_student_notifications(student_ids, notification_id)
    #    INSERT INTO student_notifications (student_id, notification_id)
    #    SELECT unnest($1::int[]), $2::uuid
    #    ON CONFLICT DO NOTHING;

    # 3. Enqueue async jobs (chunked to avoid queue overload)
    job_id = generate_uuid()
    chunks = split(student_ids, chunk_size=500)
    for chunk in chunks:
        enqueue_job(queue="email_queue", payload={
            "job_id":          job_id,
            "student_ids":     chunk,
            "notification_id": notification_id,
            "message":         message,
            "idempotency_key": hash(job_id + chunk)
        })

    return job_id  # HR can poll /jobs/{job_id}/status


# Email Worker (runs on multiple instances in parallel)
function email_worker(job):
    for student_id in job.student_ids:
        try:
            send_email(student_id, job.message, idempotency_key=job.idempotency_key + student_id)
            mark_email_sent(job.notification_id, student_id)
        catch EmailAPIError as e:
            retry_count = get_retry_count(job, student_id)
            if retry_count < 3:
                requeue_with_backoff(student_id, job, delay=2^retry_count * seconds)
            else:
                push_to_dlq(student_id, job)   # for manual review / re-send
                log.error("Final email failure", student_id, e)


# Push Worker (WebSocket / FCM — runs in parallel with email worker)
function push_worker(notification_id, student_ids):
    for student_id in student_ids:
        push_to_app(student_id, notification_id)   # WebSocket broadcast or FCM token push
```

---

### Key Design Decisions

| Decision | Reason |
|----------|--------|
| Batch DB insert before queue | DB is the source of truth; must succeed first |
| Chunked queue jobs | Prevents queue memory overload; allows parallel workers |
| Idempotency keys on email | Re-running failed jobs won't send duplicate emails |
| DLQ for final failures | Enables manual inspection and re-send for 200 failed students |
| Email and push in separate queues | Independent scaling; email slowness doesn't block push |

---

---

# Stage 6

## Priority Inbox

### Approach

**Priority Score Formula:**

```
score(notification) = weight(type) × recencyFactor(timestamp)

where:
  weight:         Placement = 3,  Result = 2,  Event = 1
  recencyFactor:  1 / (1 + hoursAgo)
```

The recency factor decays hyperbolically — a 1-hour-old notification has half the recency weight of a fresh one, without hard cutoffs.

---

### Finding Top N Efficiently (Min-Heap)

To find the top N from a stream of notifications in **O(n log k)** time:

1. Maintain a **min-heap of size N** (min by score at the root).
2. For each incoming notification, compute its score.
3. If the heap has fewer than N items → push it.
4. Else if its score > root (min in heap) → pop root, push new notification.
5. Result: heap contains the N highest-scoring notifications.

---

### Handling New Incoming Notifications

As new notifications arrive (via WebSocket or polling):
1. Compute the new notification's score.
2. If `score > heap.peek().score` → replace the minimum in the heap.
3. Re-sort / re-render the top-N list in the UI.

This maintains the priority inbox in **O(log N)** per new notification.

---

### Code
See `stage6-priority-inbox/index.js` — a working Node.js implementation that:
- Fetches live notifications from the evaluation API
- Computes priority scores using the formula above
- Uses a min-heap to extract top 10
- Logs results via the custom logger
