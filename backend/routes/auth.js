import express from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const router = express.Router();

router.post('/register',
  body('name').isString().isLength({ min: 2 }),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { name, email, password } = req.body;
    try {
      const existing = await query('SELECT id FROM users WHERE email=?', [email]);
      if (existing.length) return res.status(409).json({ error: 'Email already registered' });
      const password_hash = await bcrypt.hash(password, 10);
      const result = await query('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)', [name, email, password_hash]);
      const user = { id: result.insertId, name, email, role: 'customer' };
      const token = jwt.sign(user, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
      res.status(201).json({ user, token });
    } catch (err) { next(err); }
  }
);

router.post('/login',
  body('email').isEmail(),
  body('password').isString(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { email, password } = req.body;
    try {
      const users = await query('SELECT id, name, email, password_hash, role FROM users WHERE email=?', [email]);
      if (!users.length) return res.status(401).json({ error: 'Invalid credentials' });
      const userRow = users[0];
      const match = await bcrypt.compare(password, userRow.password_hash);
      if (!match) return res.status(401).json({ error: 'Invalid credentials' });
      const user = { id: userRow.id, name: userRow.name, email: userRow.email, role: userRow.role };
      const token = jwt.sign(user, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
      res.json({ user, token });
    } catch (err) { next(err); }
  }
);

export default router;
