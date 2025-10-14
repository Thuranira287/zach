import express from 'express';
import { body, param, query as vq, validationResult } from 'express-validator';
import { query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/',
  vq('page').optional().isInt({ min: 1 }),
  vq('limit').optional().isInt({ min: 1, max: 100 }),
  async (req, res, next) => {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '12', 10);
    const offset = (page - 1) * limit;
    try {
      const products = await query('SELECT * FROM products ORDER BY id DESC LIMIT ? OFFSET ?', [limit, offset]);
      const [{ count }] = await query('SELECT COUNT(*) as count FROM products');
      res.json({ items: products, total: count, page, limit });
    } catch (err) { next(err); }
  }
);

router.get('/:id', param('id').isInt(), async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  try {
    const rows = await query('SELECT * FROM products WHERE id=?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.post('/',
  authenticate,
  authorize(['admin','staff']),
  body('name').isString().isLength({ min: 2 }),
  body('price').isFloat({ gt: 0 }),
  body('stock').isInt({ min: 0 }),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { name, description, price, stock, image_url } = req.body;
    try {
      const result = await query('INSERT INTO products (name, description, price, stock, image_url) VALUES (?,?,?,?,?)', [name, description || null, price, stock, image_url || null]);
      const created = await query('SELECT * FROM products WHERE id=?', [result.insertId]);
      res.status(201).json(created[0]);
    } catch (err) { next(err); }
  }
);

router.put('/:id',
  authenticate,
  authorize(['admin','staff']),
  param('id').isInt(),
  body('name').optional().isString().isLength({ min: 2 }),
  body('price').optional().isFloat({ gt: 0 }),
  body('stock').optional().isInt({ min: 0 }),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const id = parseInt(req.params.id, 10);
    const fields = ['name','description','price','stock','image_url'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = ?`);
        values.push(req.body[f]);
      }
    }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    try {
      await query(`UPDATE products SET ${updates.join(', ')} WHERE id=?`, [...values, id]);
      const updated = await query('SELECT * FROM products WHERE id=?', [id]);
      res.json(updated[0]);
    } catch (err) { next(err); }
  }
);

router.delete('/:id', authenticate, authorize(['admin','staff']), param('id').isInt(), async (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  try {
    await query('DELETE FROM products WHERE id=?', [id]);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
