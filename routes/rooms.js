const router = require('express').Router();
const store = require('../store');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, (req, res) => {
  const rooms = store.getRooms();
  res.json(rooms);
});

router.post('/', authenticateToken, (req, res) => {
  const { name } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Room name must be at least 2 characters' });
  }

  if (name.length > 50) {
    return res.status(400).json({ error: 'Room name must be 50 characters or less' });
  }

  const room = store.createRoom(name, req.user.username);
  res.status(201).json(room);
});

router.get('/:id/messages', authenticateToken, (req, res) => {
  const room = store.getRoom(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });

  const messages = store.getMessages(req.params.id);
  res.json(messages);
});

module.exports = router;
