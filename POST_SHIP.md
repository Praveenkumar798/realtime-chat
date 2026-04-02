# Post-Ship Reflection — ChatPulse

## What I Built

A real-time group chat application (ChatPulse) that supports WebSocket-based messaging, user authentication, multiple chat rooms, online presence tracking, and typing indicators. The app is deployed as a single Node.js service serving both the API and frontend.

## What I Would Improve

1. **Database** — Replace JSON file storage with PostgreSQL or Redis for production scalability. The current file-based approach has race condition risks under concurrent writes.

2. **Message pagination** — Currently loading last 50 messages on room join. Should implement infinite scroll with cursor-based pagination for rooms with heavy message volumes.

3. **Message editing and deletion** — Users should be able to edit or delete their own messages within a time window.

4. **Direct messages** — The current architecture only supports group rooms. Adding 1:1 DMs would require a separate message routing layer.

5. **File sharing** — Image/file upload with preview would make the chat more practical for team use. Would use multer + cloud storage (S3).

6. **Testing** — No automated tests were written due to time constraints. Would add unit tests for auth, integration tests for Socket.IO events, and E2E tests.

## What I Learned

1. **Socket.IO room management** — The built-in room abstraction (`socket.join()`, `io.to()`) made group chat trivially easy to implement. This was more straightforward than I expected.

2. **CSP headers with WebSocket** — Helmet's Content Security Policy blocks WebSocket connections by default. Had to configure `connectSrc: ["'self'", "ws:", "wss:"]` — a subtle gotcha that took debugging.

3. **Auth for WebSocket vs HTTP** — Socket.IO's `handshake.auth` pattern is elegant for token-based auth on WebSocket connections, but it's different from HTTP middleware. Needed separate auth functions.

4. **File-based storage tradeoffs** — Chose JSON files over SQLite to avoid native compilation issues (`better-sqlite3` requires Visual Studio C++ tools on Windows). This was a deliberate tradeoff: portability over performance.

## What Took Longer Than Expected

1. **CORS + CSP configuration** — Getting Helmet.js CSP, Socket.IO CORS, and the CDN-loaded socket.io client to all work together required iterative debugging. About 20 minutes of trial and error.

2. **Typing indicator debouncing** — Getting the typing indicator to show/hide smoothly required careful timeout management on both client and server sides.

3. **Mobile sidebar UX** — Making the sidebar slide in/out on mobile while handling click-outside-to-close and not interfering with room clicks was trickier than expected.

## Time Breakdown

| Phase | Time Spent |
|---|---|
| Feature spec (SPEC.md) | 15 min |
| Backend (server, auth, routes) | 45 min |
| Frontend (HTML, CSS, JS) | 60 min |
| Testing & debugging | 30 min |
| Deployment | 20 min |
| Documentation | 15 min |
| **Total** | **~3 hours** |

## Final Thoughts

The biggest decision was choosing JSON file storage over SQLite. While SQLite would be the "correct" choice for a production app, the native dependency compilation issue on Windows made it a non-starter for a rapid-ship task. The JSON approach ships everywhere with zero friction — which aligns with the goal of actually delivering a working product.

If I were doing this for a real team, I'd start with this exact architecture (it's fast to iterate on) and swap the storage layer for PostgreSQL once the product proved its value.
