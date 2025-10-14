import express from 'express';
import { body, validationResult } from 'express-validator';
import db from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Submit feedback
router.post('/',
  authenticate,
  [
    body('order_id').isInt({ min: 1 }).withMessage('Valid order ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().trim()
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { order_id, rating, comment } = req.body;

      // Verify order belongs to user
      const [orders] = await db.query(
        'SELECT id FROM orders WHERE id = ? AND user_id = ?',
        [order_id, req.user.id]
      );

      if (orders.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Check if feedback already exists
      const [existing] = await db.query(
        'SELECT id FROM feedback WHERE order_id = ?',
        [order_id]
      );

      if (existing.length > 0) {
        return res.status(409).json({ error: 'Feedback already submitted for this order' });
      }

      // Insert feedback
      const [result] = await db.query(
        'INSERT INTO feedback (order_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
        [order_id, req.user.id, rating, comment || null]
      );

      res.status(201).json({
        message: 'Feedback submitted successfully',
        feedback: {
          id: result.insertId,
          order_id,
          rating,
          comment
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get all feedback (admin/staff only)
router.get('/',
  authenticate,
  authorize('admin', 'staff'),
  async (req, res, next) => {
    try {
      const [feedback] = await db.query(
        `SELECT f.*, u.name as user_name, u.email as user_email, o.id as order_id
        FROM feedback f
        JOIN users u ON f.user_id = u.id
        JOIN orders o ON f.order_id = o.id
        ORDER BY f.created_at DESC`
      );

      res.json(feedback);
    } catch (error) {
      next(error);
    }
  }
);

// Get user's own feedback
router.get('/my-feedback', authenticate, async (req, res, next) => {
  try {
    const [feedback] = await db.query(
      `SELECT f.*, o.id as order_id, o.total_amount
      FROM feedback f
      JOIN orders o ON f.order_id = o.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC`,
      [req.user.id]
    );

    res.json(feedback);
  } catch (error) {
    next(error);
  }
});

export default router;
