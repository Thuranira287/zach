import express from 'express';
import { body, validationResult, query } from 'express-validator';
import db from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all products with pagination
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('search').optional().trim()
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 12;
      const offset = (page - 1) * limit;
      const search = req.query.search || '';

      let query = 'SELECT * FROM products WHERE name LIKE ? OR description LIKE ?';
      const searchPattern = `%${search}%`;

      // Get total count
      const [countResult] = await db.query(
        `SELECT COUNT(*) as total FROM products WHERE name LIKE ? OR description LIKE ?`,
        [searchPattern, searchPattern]
      );
      const total = countResult[0].total;

      // Get products
      const [products] = await db.query(
        `${query} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [searchPattern, searchPattern, limit, offset]
      );

      res.json({
        products,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get single product
router.get('/:id', async (req, res, next) => {
  try {
    const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);

    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(products[0]);
  } catch (error) {
    next(error);
  }
});

// Create product (admin/staff only)
router.post('/',
  authenticate,
  authorize('admin', 'staff'),
  [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('description').optional().trim(),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    body('category').optional().trim(),
    body('image_url').optional().isURL().withMessage('Invalid image URL')
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, price, stock, category, image_url } = req.body;

      const [result] = await db.query(
        'INSERT INTO products (name, description, price, stock, category, image_url) VALUES (?, ?, ?, ?, ?, ?)',
        [name, description || null, price, stock, category || null, image_url || null]
      );

      res.status(201).json({
        message: 'Product created successfully',
        product: {
          id: result.insertId,
          name,
          description,
          price,
          stock,
          category,
          image_url
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Update product (admin/staff only)
router.put('/:id',
  authenticate,
  authorize('admin', 'staff'),
  [
    body('name').optional().trim().notEmpty(),
    body('description').optional().trim(),
    body('price').optional().isFloat({ min: 0 }),
    body('stock').optional().isInt({ min: 0 }),
    body('category').optional().trim(),
    body('image_url').optional().isURL()
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const updates = [];
      const values = [];

      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined) {
          updates.push(`${key} = ?`);
          values.push(req.body[key]);
        }
      });

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(req.params.id);

      const [result] = await db.query(
        `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json({ message: 'Product updated successfully' });
    } catch (error) {
      next(error);
    }
  }
);

// Delete product (admin only)
router.delete('/:id',
  authenticate,
  authorize('admin'),
  async (req, res, next) => {
    try {
      const [result] = await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
