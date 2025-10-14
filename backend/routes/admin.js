import express from 'express';
import { query, validationResult } from 'express-validator';
import db from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// All routes require admin/staff access
router.use(authenticate);
router.use(authorize('admin', 'staff'));

// Sales summary
router.get('/sales-summary',
  [
    query('period').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid period'),
    query('start_date').optional().isDate().withMessage('Invalid start date'),
    query('end_date').optional().isDate().withMessage('Invalid end date')
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const period = req.query.period || 'daily';
      let dateFilter = '';
      
      if (period === 'daily') {
        dateFilter = 'DATE(created_at) = CURDATE()';
      } else if (period === 'weekly') {
        dateFilter = 'YEARWEEK(created_at) = YEARWEEK(NOW())';
      } else if (period === 'monthly') {
        dateFilter = 'YEAR(created_at) = YEAR(NOW()) AND MONTH(created_at) = MONTH(NOW())';
      }

      // Custom date range
      if (req.query.start_date && req.query.end_date) {
        dateFilter = `DATE(created_at) BETWEEN ? AND ?`;
      }

      const params = req.query.start_date && req.query.end_date 
        ? [req.query.start_date, req.query.end_date]
        : [];

      // Total sales
      const [salesData] = await db.query(
        `SELECT 
          COUNT(*) as total_orders,
          SUM(total_amount) as total_revenue,
          AVG(total_amount) as average_order_value,
          COUNT(DISTINCT user_id) as unique_customers
        FROM orders
        WHERE ${dateFilter} AND status != 'cancelled'`,
        params
      );

      // Sales by status
      const [statusBreakdown] = await db.query(
        `SELECT status, COUNT(*) as count, SUM(total_amount) as revenue
        FROM orders
        WHERE ${dateFilter}
        GROUP BY status`,
        params
      );

      // Top products
      const [topProducts] = await db.query(
        `SELECT p.id, p.name, SUM(oi.quantity) as total_sold, SUM(oi.quantity * oi.price) as revenue
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        JOIN orders o ON oi.order_id = o.id
        WHERE ${dateFilter} AND o.status != 'cancelled'
        GROUP BY p.id, p.name
        ORDER BY total_sold DESC
        LIMIT 10`,
        params
      );

      res.json({
        period,
        summary: salesData[0],
        statusBreakdown,
        topProducts
      });
    } catch (error) {
      next(error);
    }
  }
);

// Low stock alerts
router.get('/low-stock',
  [
    query('threshold').optional().isInt({ min: 0 }).withMessage('Threshold must be non-negative')
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const threshold = parseInt(req.query.threshold) || 10;

      const [products] = await db.query(
        `SELECT id, name, stock, price, category
        FROM products
        WHERE stock <= ?
        ORDER BY stock ASC`,
        [threshold]
      );

      res.json({
        threshold,
        count: products.length,
        products
      });
    } catch (error) {
      next(error);
    }
  }
);

// All orders (admin view)
router.get('/orders', async (req, res, next) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, u.name as customer_name, u.email as customer_email
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
      LIMIT 100`
    );

    res.json(orders);
  } catch (error) {
    next(error);
  }
});

// Dashboard statistics
router.get('/dashboard-stats', async (req, res, next) => {
  try {
    // Total users
    const [userCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "customer"');
    
    // Total products
    const [productCount] = await db.query('SELECT COUNT(*) as count FROM products');
    
    // Pending orders
    const [pendingOrders] = await db.query('SELECT COUNT(*) as count FROM orders WHERE status = "pending"');
    
    // Today's revenue
    const [todayRevenue] = await db.query(
      `SELECT COALESCE(SUM(total_amount), 0) as revenue 
      FROM orders 
      WHERE DATE(created_at) = CURDATE() AND status != 'cancelled'`
    );

    // Recent feedback
    const [recentFeedback] = await db.query(
      `SELECT f.*, u.name as user_name 
      FROM feedback f
      JOIN users u ON f.user_id = u.id
      ORDER BY f.created_at DESC
      LIMIT 5`
    );

    res.json({
      totalCustomers: userCount[0].count,
      totalProducts: productCount[0].count,
      pendingOrders: pendingOrders[0].count,
      todayRevenue: todayRevenue[0].revenue,
      recentFeedback
    });
  } catch (error) {
    next(error);
  }
});

export default router;
