# Feature Spec: Real-Time Group Chat

## Problem Statement

Modern teams need lightweight, instant communication tools for quick collaboration. Existing solutions (Slack, Discord) are feature-bloated and require account creation. This project delivers a minimal, zero-friction real-time group chat where users can create rooms, invite others via link, and start chatting instantly — no account needed (optional authentication for persistent identity).

## Scope

### In Scope (MVP)
- **WebSocket-based real-time messaging** using Socket.IO
- **Chat rooms** — create, join, and list public rooms
- **User identity** — username-based login with JWT authentication
- **Message history** — persist last 50 messages per room (SQLite)
- **Online presence** — see who's currently in a room
- **Typing indicators** — see when someone is typing
- **Responsive UI** — works on desktop and mobile browsers
- **Security** — input sanitization, rate limiting, Helmet.js headers

### Out of Scope (Future)
- End-to-end encryption (E2EE)
- File/image uploads
- Direct messages (DMs)
- Push notifications
- Message editing/deletion
- OAuth (Google, GitHub login)
- Voice/video calls

## Key Decisions

| Decision | Choice | Reasoning |
|---|---|---|
| Transport | Socket.IO | Handles fallbacks, reconnection, and rooms natively |
| Database | SQLite (better-sqlite3) | Zero-config, sufficient for demo scale |
| Auth | JWT + bcrypt | Lightweight, stateless, secure |
| Frontend | Vanilla HTML/CSS/JS | No build step, fastest to ship, easy to deploy |
| Deployment | Render (single service) | Serves both API and static files |

## Architecture

```
Client (Browser)          Server (Node.js)
 ┌──────────┐            ┌──────────────┐
 │  HTML/JS │◄──Socket──►│  Socket.IO   │
 │  Client  │──HTTP──────►│  Express API │
 └──────────┘            │  SQLite DB   │
                         └──────────────┘
```

- Single Node.js process serves static files + WebSocket connections
- Messages broadcast to all room members in real-time
- Last 50 messages per room persisted for new joiners

## API Endpoints

| Method | Route | Description |
|---|---|---|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Get JWT token |
| GET | /api/rooms | List all rooms |
| POST | /api/rooms | Create a room |
| GET | /api/rooms/:id/messages | Get message history |

## WebSocket Events

| Event | Direction | Payload |
|---|---|---|
| `join-room` | Client → Server | `{ roomId }` |
| `leave-room` | Client → Server | `{ roomId }` |
| `send-message` | Client → Server | `{ roomId, content }` |
| `new-message` | Server → Client | `{ id, username, content, timestamp }` |
| `typing` | Client → Server | `{ roomId }` |
| `user-typing` | Server → Client | `{ username }` |
| `room-users` | Server → Client | `[{ username, ... }]` |

## Success Criteria
1. Two users in different browsers can chat in real-time
2. Messages persist across page reloads
3. Room list updates dynamically
4. App is deployed and accessible via public URL
5. No security vulnerabilities (auth, XSS, injection)
