import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { query } from '../db.js';

const router = express.Router();

router.post('/', authenticate, body('message').isString().isLength({ min: 5 }), body('rating').optional().isInt({ min: 1, max: 5 }), async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const { message, rating } = req.body;
  try {
    await query('INSERT INTO feedback (user_id, message, rating) VALUES (?,?,?)', [req.user.id, message, rating || null]);
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const rows = await query('SELECT f.*, u.name as user_name FROM feedback f LEFT JOIN users u ON u.id = f.user_id ORDER BY f.id DESC');
    res.json(rows);
  } catch (err) { next(err); }
});

export default router;
