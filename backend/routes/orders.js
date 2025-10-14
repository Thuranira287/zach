import express from 'express';
import { body, param, validationResult } from 'express-validator';
import { getConnection, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/',
  authenticate,
  body('items').isArray({ min: 1 }),
  body('items.*.product_id').isInt({ min: 1 }),
  body('items.*.quantity').isInt({ min: 1 }),
  body('total_amount').isFloat({ gt: 0 }),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { items, total_amount } = req.body;
    const conn = await getConnection();
    try {
      await conn.beginTransaction();
      const [orderResult] = await conn.query('INSERT INTO orders (user_id, total_amount) VALUES (?,?)', [req.user.id, total_amount]);
      const orderId = orderResult.insertId;

      for (const item of items) {
        const [rows] = await conn.query('SELECT price, stock FROM products WHERE id=? FOR UPDATE', [item.product_id]);
        if (!rows.length) throw Object.assign(new Error('Product not found'), { status: 404 });
        const { price, stock } = rows[0];
        if (stock < item.quantity) throw Object.assign(new Error('Insufficient stock'), { status: 400 });
        await conn.query('UPDATE products SET stock = stock - ? WHERE id=?', [item.quantity, item.product_id]);
        await conn.query('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?,?,?,?)', [orderId, item.product_id, item.quantity, price]);
      }

      await conn.commit();
      const order = await query('SELECT * FROM orders WHERE id=?', [orderId]);
      const orderItems = await query('SELECT * FROM order_items WHERE order_id=?', [orderId]);
      res.status(201).json({ order: order[0], items: orderItems });
    } catch (err) {
      await conn.rollback();
      next(err);
    } finally {
      conn.release();
    }
  }
);

router.get('/', authenticate, async (req, res, next) => {
  try {
    const orders = await query('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC', [req.user.id]);
    res.json(orders);
  } catch (err) { next(err); }
});

router.get('/all', authenticate, authorize(['admin','staff']), async (req, res, next) => {
  try {
    const orders = await query('SELECT * FROM orders ORDER BY id DESC');
    res.json(orders);
  } catch (err) { next(err); }
});

router.get('/:id', authenticate, param('id').isInt(), async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  try {
    const [order] = await query('SELECT * FROM orders WHERE id=?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.user_id !== req.user.id && !['admin','staff'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const items = await query('SELECT * FROM order_items WHERE order_id=?', [id]);
    res.json({ order, items });
  } catch (err) { next(err); }
});

router.put('/:id/status', authenticate, authorize(['admin','staff']), param('id').isInt(), body('status').isIn(['pending','paid','processing','shipped','delivered','cancelled']), async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  try {
    await query('UPDATE orders SET status=? WHERE id=?', [status, id]);
    const [order] = await query('SELECT * FROM orders WHERE id=?', [id]);
    res.json(order);
  } catch (err) { next(err); }
});

export default router;
