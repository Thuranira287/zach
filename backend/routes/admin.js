import express from 'express';
import { subDays, format } from 'date-fns';
import { authorize, authenticate } from '../middleware/auth.js';
import { query } from '../db.js';

const router = express.Router();

router.get('/sales-summary', authenticate, authorize(['admin','staff']), async (req, res, next) => {
  try {
    const daily = await query(
      `SELECT DATE(created_at) as d, SUM(total_amount) as total
       FROM orders WHERE status IN ('paid','processing','shipped','delivered')
       GROUP BY DATE(created_at) ORDER BY d DESC LIMIT 14`
    );
    res.json({ daily });
  } catch (err) { next(err); }
});

router.get('/low-stock', authenticate, authorize(['admin','staff']), async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM products WHERE stock <= ? ORDER BY stock ASC LIMIT 50', [10]);
    res.json(rows);
  } catch (err) { next(err); }
});

export default router;
