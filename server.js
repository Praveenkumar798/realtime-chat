require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const crypto = require('crypto');

const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const { authenticateSocket } = require('./middleware/auth');
const store = require('./store');

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    methods: ['GET', 'POST']
  }
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.socket.io"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      connectSrc: ["'self'", "ws:", "wss:"],
      imgSrc: ["'self'", "data:"]
    }
  }
}));
app.use(cors());
app.use(express.json({ limit: '10kb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests' }
});
app.use('/api/', limiter);

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// ============= SOCKET.IO =============
const onlineUsers = new Map(); // socketId -> { username, roomId }

io.use(authenticateSocket);

io.on('connection', (socket) => {
  const username = socket.user.username;
  console.log(`✅ ${username} connected`);

  // Join a room
  socket.on('join-room', (roomId) => {
    const room = store.getRoom(roomId);
    if (!room) {
      socket.emit('error-msg', { message: 'Room not found' });
      return;
    }

    // Leave previous room
    const prev = onlineUsers.get(socket.id);
    if (prev?.roomId) {
      socket.leave(prev.roomId);
      io.to(prev.roomId).emit('user-left', { username });
      broadcastRoomUsers(prev.roomId);
    }

    // Join new room
    socket.join(roomId);
    onlineUsers.set(socket.id, { username, roomId });

    // Send message history
    const messages = store.getMessages(roomId);
    socket.emit('message-history', messages);

    // Notify room
    io.to(roomId).emit('user-joined', { username, timestamp: new Date().toISOString() });
    broadcastRoomUsers(roomId);
  });

  // Send message
  socket.on('send-message', ({ roomId, content }) => {
    if (!content || typeof content !== 'string' || content.trim().length === 0) return;
    if (content.length > 1000) return;

    // Sanitize content
    const sanitized = content.replace(/</g, '&lt;').replace(/>/g, '&gt;').trim();

    const message = {
      id: crypto.randomUUID(),
      username,
      content: sanitized,
      roomId,
      timestamp: new Date().toISOString()
    };

    store.addMessage(roomId, message);
    io.to(roomId).emit('new-message', message);
  });

  // Typing indicator
  socket.on('typing', ({ roomId }) => {
    socket.to(roomId).emit('user-typing', { username });
  });

  socket.on('stop-typing', ({ roomId }) => {
    socket.to(roomId).emit('user-stop-typing', { username });
  });

  // Leave room
  socket.on('leave-room', ({ roomId }) => {
    socket.leave(roomId);
    onlineUsers.delete(socket.id);
    io.to(roomId).emit('user-left', { username });
    broadcastRoomUsers(roomId);
  });

  // Disconnect
  socket.on('disconnect', () => {
    const user = onlineUsers.get(socket.id);
    if (user?.roomId) {
      io.to(user.roomId).emit('user-left', { username });
      broadcastRoomUsers(user.roomId);
    }
    onlineUsers.delete(socket.id);
    console.log(`❌ ${username} disconnected`);
  });
});

function broadcastRoomUsers(roomId) {
  const users = [];
  for (const [, user] of onlineUsers) {
    if (user.roomId === roomId) {
      users.push({ username: user.username });
    }
  }
  io.to(roomId).emit('room-users', users);
}

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
