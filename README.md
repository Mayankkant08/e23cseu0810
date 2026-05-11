# Campus Notification Platform

A full-stack campus notification system built for students to receive real-time Placement, Event, and Result notifications.

## Repository Structure

```
├── notification_system_design.md   # Stages 1–6 design document
├── stage6-priority-inbox/          # Stage 6: Priority Inbox (Node.js)
│   ├── index.js                    # Min-heap priority inbox implementation
│   ├── logger.js                   # Winston logging middleware
│   ├── package.json
│   └── .env                        # Set API_KEY here
└── stage7-react-app/               # Stage 7: React Frontend (Vite + MUI)
    ├── src/
    │   ├── pages/
    │   │   ├── AllNotifications.jsx
    │   │   └── PriorityInbox.jsx
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   └── NotificationCard.jsx
    │   ├── services/api.js
    │   ├── utils/priorityScore.js
    │   ├── theme.js
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env                        # Set VITE_API_KEY here
    └── package.json
```

## Stage 6 — Priority Inbox (Node.js)

### Setup
```bash
cd stage6-priority-inbox
# Add your API key to .env:  API_KEY=your_key_here
npm install
node index.js
```

### How It Works
- **Priority Score** = `weight(type) × 1/(1 + hoursAgo)`
- Weights: Placement=3, Result=2, Event=1
- Uses a **min-heap of size N** for O(n log k) efficiency
- Falls back to mock data if API key is not configured

## Stage 7 — React Frontend

### Setup
```bash
cd stage7-react-app
# Add your API key to .env:  VITE_API_KEY=your_key_here
npm install
npm run dev
# Opens at http://localhost:3000
```

### Features
- **All Notifications** page: paginated list, type filter, mark read/unread, unread badge
- **Priority Inbox** page: top-N slider (5–50), type filter, priority scores, rank badges
- Read state persisted in `localStorage`
- Responsive design (desktop + mobile)
- Material UI v5 dark theme
- Mock data fallback when API is unreachable

## API Configuration

Set the API key in both `.env` files:
- `stage6-priority-inbox/.env` → `API_KEY=your_key`
- `stage7-react-app/.env` → `VITE_API_KEY=your_key`
