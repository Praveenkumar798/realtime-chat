# ChatPulse — Real-Time Group Chat

<div align="center">

**Real-time group messaging**

[![Developer](https://img.shields.io/badge/Developer-Praveen%20Kumar-2563EB?style=for-the-badge&logo=github)](https://github.com/Praveenkumar798)

</div>

## Architecture at a glance

```mermaid
flowchart LR
 A[Browser] --> B[Express authentication]
 B --> C[Socket.IO rooms]
 C --> D[JSON persistence]
```


A WebSocket-based real-time group chat application built with Node.js, Express, and Socket.IO.

## Features

- 🔐 **User Authentication** — Register and login with JWT-based auth
- 💬 **Real-Time Messaging** — Instant message delivery via WebSocket
- 🏠 **Chat Rooms** — Create and join multiple rooms
- 👥 **Online Presence** — See who's currently in the room
- ⌨️ **Typing Indicators** — See when someone is typing
- 📜 **Message History** — Last 50 messages persisted per room
- 📱 **Responsive UI** — Works on desktop and mobile
- 🔒 **Security** — Helmet.js, input sanitization, rate limiting, CORS

## Tech Stack

| Component | Technology |
|---|---|
| Backend | Node.js + Express |
| Real-time | Socket.IO (WebSocket) |
| Auth | JWT + bcrypt |
| Storage | JSON file-based persistence |
| Security | Helmet.js, rate limiting, CORS |
| Frontend | Vanilla HTML/CSS/JS |

## Setup

1. Clone the repository
```bash
git clone https://github.com/Praveenkumar798/realtime-chat.git
cd realtime-chat
```

2. Install dependencies
```bash
npm install
```

3. Configure environment
```bash
cp .env.example .env
# Edit .env with your values
```

4. Start the server
```bash
npm start
```

5. Open http://localhost:3000

## Project Structure

```
realtime-chat/
├── server.js              # Main server (Express + Socket.IO)
├── store.js               # JSON file-based data persistence
├── middleware/
│   └── auth.js            # JWT auth for HTTP and WebSocket
├── routes/
│   ├── auth.js            # Login/Register endpoints
│   └── rooms.js           # Room CRUD endpoints
├── public/
│   ├── index.html         # Frontend HTML
│   ├── styles.css         # Dark theme CSS
│   └── app.js             # Frontend JavaScript
├── SPEC.md                # Feature specification
├── POST_SHIP.md           # Post-ship reflection
└── package.json
```

## Key Decisions

1. **Socket.IO over raw WebSocket** — Built-in room management, auto-reconnection, and graceful fallback
2. **JSON file storage over SQLite** — Zero native dependencies, works everywhere without C++ build tools
3. **Vanilla frontend** — No build step, instant deployment, easy to understand
4. **Single-process architecture** — Server serves both API and static files for simple deployment

## Security Measures

- JWT auth with explicit HS256 algorithm
- Input sanitization (XSS prevention)
- Rate limiting on API endpoints
- Helmet.js security headers
- CORS origin whitelist
- Message length limits (1000 chars)
- No secrets in source code

## License

MIT


## Deployment review checklist

- Use synthetic demo data and environment variables for credentials.
- Review dependencies and access controls before public deployment.
- Run documented setup and tests before releasing changes.
