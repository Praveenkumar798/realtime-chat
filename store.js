const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');
const MESSAGES_DIR = path.join(DATA_DIR, 'messages');

// Ensure data directories exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(MESSAGES_DIR)) fs.mkdirSync(MESSAGES_DIR, { recursive: true });

function readJSON(filepath, defaultValue = []) {
  try {
    if (fs.existsSync(filepath)) {
      return JSON.parse(fs.readFileSync(filepath, 'utf8'));
    }
  } catch {}
  return defaultValue;
}

function writeJSON(filepath, data) {
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
}

// ===== USERS =====

function getUsers() {
  return readJSON(USERS_FILE, []);
}

function findUser(username) {
  return getUsers().find(u => u.username === username);
}

function createUser(username, hashedPassword) {
  const users = getUsers();
  const user = {
    id: crypto.randomUUID(),
    username,
    password: hashedPassword,
    createdAt: new Date().toISOString()
  };
  users.push(user);
  writeJSON(USERS_FILE, users);
  return user;
}

// ===== ROOMS =====

function getRooms() {
  return readJSON(ROOMS_FILE, []);
}

function getRoom(roomId) {
  return getRooms().find(r => r.id === roomId);
}

function createRoom(name, createdBy) {
  const rooms = getRooms();
  const room = {
    id: crypto.randomUUID(),
    name: name.replace(/</g, '&lt;').replace(/>/g, '&gt;').trim(),
    createdBy,
    createdAt: new Date().toISOString()
  };
  rooms.push(room);
  writeJSON(ROOMS_FILE, rooms);
  return room;
}

// ===== MESSAGES =====

function getMessagesFile(roomId) {
  return path.join(MESSAGES_DIR, `${roomId}.json`);
}

function getMessages(roomId, limit = 50) {
  const messages = readJSON(getMessagesFile(roomId), []);
  return messages.slice(-limit);
}

function addMessage(roomId, message) {
  const filepath = getMessagesFile(roomId);
  const messages = readJSON(filepath, []);
  messages.push(message);
  // Keep only last 200 messages
  const trimmed = messages.slice(-200);
  writeJSON(filepath, trimmed);
  return message;
}

module.exports = {
  getUsers, findUser, createUser,
  getRooms, getRoom, createRoom,
  getMessages, addMessage
};
