import express from 'express';
import { body, validationResult } from 'express-validator';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Create order
router.post('/',
  authenticate,
  [
    body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
    body('items.*.product_id').isInt({ min: 1 }).withMessage('Invalid product ID'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('delivery_address').trim().notEmpty().withMessage('Delivery address is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required')
  ],
  async (req, res, next) => {
    const connection = await db.getConnection();
    
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { items, delivery_address, phone } = req.body;

      await connection.beginTransaction();

      // Calculate total and check stock
      let totalAmount = 0;
      const orderItems = [];

      for (const item of items) {
        const [products] = await connection.query(
          'SELECT id, name, price, stock FROM products WHERE id = ?',
          [item.product_id]
        );

        if (products.length === 0) {
          await connection.rollback();
          return res.status(404).json({ error: `Product ${item.product_id} not found` });
        }

        const product = products[0];

        if (product.stock < item.quantity) {
          await connection.rollback();
          return res.status(400).json({ 
            error: `Insufficient stock for ${product.name}. Available: ${product.stock}` 
          });
        }

        totalAmount += product.price * item.quantity;
        orderItems.push({
          product_id: product.id,
          quantity: item.quantity,
          price: product.price
        });

        // Update stock
        await connection.query(
          'UPDATE products SET stock = stock - ? WHERE id = ?',
          [item.quantity, product.id]
        );
      }

      // Create order
      const [orderResult] = await connection.query(
        'INSERT INTO orders (user_id, total_amount, status, delivery_address, phone) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, totalAmount, 'pending', delivery_address, phone]
      );

      const orderId = orderResult.insertId;

      // Insert order items
      for (const item of orderItems) {
        await connection.query(
          'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
          [orderId, item.product_id, item.quantity, item.price]
        );
      }

      await connection.commit();

      res.status(201).json({
        message: 'Order created successfully',
        order: {
          id: orderId,
          total_amount: totalAmount,
          status: 'pending'
        }
      });
    } catch (error) {
      await connection.rollback();
      next(error);
    } finally {
      connection.release();
    }
  }
);

// Get user's orders
router.get('/my-orders', authenticate, async (req, res, next) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, 
        GROUP_CONCAT(
          JSON_OBJECT(
            'product_id', oi.product_id,
            'product_name', p.name,
            'quantity', oi.quantity,
            'price', oi.price
          )
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.user_id = ?
      GROUP BY o.id
      ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    // Parse items JSON
    const parsedOrders = orders.map(order => ({
      ...order,
      items: order.items ? JSON.parse(`[${order.items}]`) : []
    }));

    res.json(parsedOrders);
  } catch (error) {
    next(error);
  }
});

// Get single order
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, 
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'product_id', oi.product_id,
            'product_name', p.name,
            'quantity', oi.quantity,
            'price', oi.price,
            'image_url', p.image_url
          )
        ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = ? AND o.user_id = ?
      GROUP BY o.id`,
      [req.params.id, req.user.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(orders[0]);
  } catch (error) {
    next(error);
  }
});

// Update order status (for payment callbacks and admin)
router.patch('/:id/status',
  authenticate,
  [
    body('status').isIn(['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'])
      .withMessage('Invalid status')
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { status } = req.body;
      const orderId = req.params.id;

      // Check if order belongs to user (unless admin/staff)
      let query = 'UPDATE orders SET status = ? WHERE id = ?';
      let params = [status, orderId];

      if (req.user.role === 'customer') {
        query += ' AND user_id = ?';
        params.push(req.user.id);
      }

      const [result] = await db.query(query, params);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      res.json({ message: 'Order status updated successfully', status });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
