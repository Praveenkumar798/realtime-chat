const router = require('express').Router();
const bcrypt = require('bcryptjs');
const store = require('../store');
const { generateToken } = require('../middleware/auth');

router.post('/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const sanitizedUsername = username.replace(/[^a-zA-Z0-9_]/g, '').trim();
  if (sanitizedUsername.length < 3) {
    return res.status(400).json({ error: 'Username can only contain letters, numbers, and underscores' });
  }

  if (store.findUser(sanitizedUsername)) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const hashed = bcrypt.hashSync(password, 10);
  const user = store.createUser(sanitizedUsername, hashed);
  const token = generateToken({ id: user.id, username: user.username });

  res.status(201).json({ token, username: user.username });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const user = store.findUser(username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = generateToken({ id: user.id, username: user.username });
  res.json({ token, username: user.username });
});

module.exports = router;
