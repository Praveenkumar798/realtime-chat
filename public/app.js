// ===== STATE =====
let token = localStorage.getItem('token');
let username = localStorage.getItem('username');
let currentRoomId = null;
let socket = null;
let typingTimeout = null;

// ===== DOM ELEMENTS =====
const $ = id => document.getElementById(id);
const authScreen = $('auth-screen');
const chatScreen = $('chat-screen');
const authForm = $('auth-form');
const authError = $('auth-error');
const loginBtn = $('login-btn');
const registerBtn = $('register-btn');
const logoutBtn = $('logout-btn');
const sidebar = $('sidebar');
const roomList = $('room-list');
const onlineUsers = $('online-users');
const onlineCount = $('online-count');
const messagesContainer = $('messages-container');
const messageForm = $('message-form');
const messageInput = $('message-input');
const roomNameEl = $('room-name');
const roomStatus = $('room-status');
const typingIndicator = $('typing-indicator');
const typingUser = $('typing-user');
const createRoomBtn = $('create-room-btn');
const createRoomModal = $('create-room-modal');
const createRoomForm = $('create-room-form');
const cancelRoom = $('cancel-room');
const mobileMenu = $('mobile-menu');

// ===== API HELPERS =====
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { ...headers, ...options.headers }
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ===== AUTH =====
function showScreen(screen) {
  authScreen.classList.remove('active');
  chatScreen.classList.remove('active');
  screen.classList.add('active');
}

loginBtn.addEventListener('click', async (e) => {
  e.preventDefault();
  const user = $('auth-username').value.trim();
  const pass = $('auth-password').value;
  authError.textContent = '';

  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: user, password: pass })
    });
    saveAuth(data.token, data.username);
  } catch (err) {
    authError.textContent = err.message;
  }
});

registerBtn.addEventListener('click', async () => {
  const user = $('auth-username').value.trim();
  const pass = $('auth-password').value;
  authError.textContent = '';

  if (user.length < 3) { authError.textContent = 'Username must be at least 3 characters'; return; }
  if (pass.length < 6) { authError.textContent = 'Password must be at least 6 characters'; return; }

  try {
    const data = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username: user, password: pass })
    });
    saveAuth(data.token, data.username);
  } catch (err) {
    authError.textContent = err.message;
  }
});

function saveAuth(t, u) {
  token = t;
  username = u;
  localStorage.setItem('token', t);
  localStorage.setItem('username', u);
  initChat();
}

logoutBtn.addEventListener('click', () => {
  token = null;
  username = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  if (socket) socket.disconnect();
  showScreen(authScreen);
});

// ===== CHAT INIT =====
function initChat() {
  showScreen(chatScreen);
  $('current-username').textContent = username;
  $('user-avatar').textContent = username[0].toUpperCase();

  connectSocket();
  loadRooms();
}

// ===== SOCKET.IO =====
function connectSocket() {
  if (socket) socket.disconnect();

  socket = io({
    auth: { token }
  });

  socket.on('connect', () => {
    console.log('✅ Connected to server');
  });

  socket.on('connect_error', (err) => {
    console.error('Socket error:', err.message);
    if (err.message === 'Authentication required' || err.message === 'Invalid token') {
      logoutBtn.click();
    }
  });

  socket.on('message-history', (messages) => {
    messagesContainer.innerHTML = '';
    messages.forEach(msg => appendMessage(msg));
    scrollToBottom();
  });

  socket.on('new-message', (msg) => {
    appendMessage(msg);
    scrollToBottom();
  });

  socket.on('user-joined', ({ username: user, timestamp }) => {
    appendSystemMessage(`${user} joined the room`);
    scrollToBottom();
  });

  socket.on('user-left', ({ username: user }) => {
    appendSystemMessage(`${user} left the room`);
    scrollToBottom();
  });

  socket.on('room-users', (users) => {
    renderOnlineUsers(users);
  });

  socket.on('user-typing', ({ username: user }) => {
    if (user !== username) {
      typingUser.textContent = user;
      typingIndicator.style.display = 'flex';
      clearTimeout(window._typingHideTimeout);
      window._typingHideTimeout = setTimeout(() => {
        typingIndicator.style.display = 'none';
      }, 3000);
    }
  });

  socket.on('user-stop-typing', () => {
    typingIndicator.style.display = 'none';
  });

  socket.on('error-msg', ({ message }) => {
    console.error('Server error:', message);
  });
}

// ===== ROOMS =====
async function loadRooms() {
  try {
    const rooms = await api('/rooms');
    renderRooms(rooms);
  } catch (err) {
    console.error('Failed to load rooms:', err);
  }
}

function renderRooms(rooms) {
  if (rooms.length === 0) {
    roomList.innerHTML = '<div class="empty-state">No rooms yet. Create one!</div>';
    return;
  }

  roomList.innerHTML = rooms.map(room => `
    <div class="room-item ${room.id === currentRoomId ? 'active' : ''}"
         data-room-id="${room.id}" data-room-name="${room.name}">
      ${room.name}
    </div>
  `).join('');

  roomList.querySelectorAll('.room-item').forEach(el => {
    el.addEventListener('click', () => joinRoom(el.dataset.roomId, el.dataset.roomName));
  });
}

function joinRoom(roomId, roomName) {
  currentRoomId = roomId;
  roomNameEl.textContent = `# ${roomName}`;
  roomStatus.textContent = 'Connected';
  messageForm.style.display = 'flex';
  messagesContainer.innerHTML = '';

  // Update active room in sidebar
  roomList.querySelectorAll('.room-item').forEach(el => {
    el.classList.toggle('active', el.dataset.roomId === roomId);
  });

  socket.emit('join-room', roomId);
  messageInput.focus();

  // Close mobile sidebar
  sidebar.classList.remove('open');
}

// Create room
createRoomBtn.addEventListener('click', () => {
  createRoomModal.style.display = 'flex';
  $('room-name-input').focus();
});

cancelRoom.addEventListener('click', () => {
  createRoomModal.style.display = 'none';
});

createRoomForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('room-name-input').value.trim();
  if (!name) return;

  try {
    const room = await api('/rooms', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
    createRoomModal.style.display = 'none';
    $('room-name-input').value = '';
    await loadRooms();
    joinRoom(room.id, room.name);
  } catch (err) {
    alert(err.message);
  }
});

// ===== MESSAGES =====
function appendMessage(msg) {
  const isOwn = msg.username === username;
  const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const div = document.createElement('div');
  div.className = `message ${isOwn ? 'own' : ''}`;
  div.innerHTML = `
    <div class="message-header">
      <span class="message-author">${msg.username}</span>
      <span class="message-time">${time}</span>
    </div>
    <div class="message-bubble">${msg.content}</div>
  `;
  messagesContainer.appendChild(div);
}

function appendSystemMessage(text) {
  const div = document.createElement('div');
  div.className = 'system-message';
  div.textContent = text;
  messagesContainer.appendChild(div);
}

function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Send message
messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const content = messageInput.value.trim();
  if (!content || !currentRoomId) return;

  socket.emit('send-message', { roomId: currentRoomId, content });
  socket.emit('stop-typing', { roomId: currentRoomId });
  messageInput.value = '';
  messageInput.focus();
});

// Typing indicator
messageInput.addEventListener('input', () => {
  if (!currentRoomId) return;
  socket.emit('typing', { roomId: currentRoomId });

  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.emit('stop-typing', { roomId: currentRoomId });
  }, 2000);
});

// ===== ONLINE USERS =====
function renderOnlineUsers(users) {
  onlineCount.textContent = users.length;
  onlineUsers.innerHTML = users.map(u => `
    <div class="online-user">
      <span class="online-dot"></span>
      ${u.username}
    </div>
  `).join('');
}

// ===== MOBILE =====
mobileMenu.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

// Close sidebar on outside click (mobile)
document.addEventListener('click', (e) => {
  if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
    if (!sidebar.contains(e.target) && e.target !== mobileMenu) {
      sidebar.classList.remove('open');
    }
  }
});

// Close modal on outside click
createRoomModal.addEventListener('click', (e) => {
  if (e.target === createRoomModal) {
    createRoomModal.style.display = 'none';
  }
});

// ===== INIT =====
if (token && username) {
  initChat();
} else {
  showScreen(authScreen);
}
