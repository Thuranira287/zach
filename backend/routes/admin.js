const express = require('express')
const db = require('../db')
const { authenticateToken, requireAdmin } = require('../middleware/auth')

const router = express.Router()

// Get dashboard statistics
router.get('/dashboard-stats', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    // Today's revenue
    const [todayRevenue] = await db.execute(
      `SELECT COALESCE(SUM(total_amount), 0) as revenue
       FROM orders 
       WHERE DATE(created_at) = CURDATE() AND status = 'delivered'`
    )

    // Total products
    const [totalProducts] = await db.execute(
      'SELECT COUNT(*) as count FROM products WHERE is_active = TRUE'
    )

    // Total orders
    const [totalOrders] = await db.execute(
      'SELECT COUNT(*) as count FROM orders'
    )

    // Low stock products
    const [lowStockProducts] = await db.execute(
      'SELECT COUNT(*) as count FROM products WHERE stock_quantity <= 5 AND is_active = TRUE'
    )

    // Recent orders
    const [recentOrders] = await db.execute(
      `SELECT o.*, u.name as customer_name
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC
       LIMIT 5`
    )

    // Top selling products
    const [topProducts] = await db.execute(
      `SELECT p.name, p.category, SUM(oi.quantity) as total_sold, SUM(oi.quantity * oi.price) as revenue
       FROM products p
       LEFT JOIN order_items oi ON p.id = oi.product_id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status = 'delivered'
       WHERE p.is_active = TRUE
       GROUP BY p.id, p.name, p.category
       ORDER BY total_sold DESC
       LIMIT 5`
    )

    res.json({
      success: true,
      todayRevenue: todayRevenue[0].revenue,
      totalProducts: totalProducts[0].count,
      totalOrders: totalOrders[0].count,
      lowStockCount: lowStockProducts[0].count,
      recentOrders,
      topProducts
    })
  } catch (error) {
    next(error)
  }
})

// Get sales report
router.get('/sales-report', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const period = req.query.period || 'daily' // daily, weekly, monthly

    let dateCondition = ''
    let groupBy = ''

    switch (period) {
      case 'daily':
        dateCondition = 'DATE(created_at) = CURDATE()'
        groupBy = 'DATE(created_at)'
        break
      case 'weekly':
        dateCondition = 'created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)'
        groupBy = 'DATE(created_at)'
        break
      case 'monthly':
        dateCondition = 'created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)'
        groupBy = 'DATE(created_at)'
        break
      default:
        dateCondition = 'DATE(created_at) = CURDATE()'
        groupBy = 'DATE(created_at)'
    }

    // Sales summary
    const [salesSummary] = await db.execute(
      `SELECT 
        COUNT(*) as orders_count,
        COALESCE(SUM(total_amount), 0) as total_sales,
        COALESCE(AVG(total_amount), 0) as average_order_value
       FROM orders 
       WHERE ${dateCondition} AND status = 'delivered'`
    )

    // Sales by day
    const [salesByDay] = await db.execute(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as orders_count,
        COALESCE(SUM(total_amount), 0) as total_sales
       FROM orders 
       WHERE ${dateCondition} AND status = 'delivered'
       GROUP BY ${groupBy}
       ORDER BY date DESC`
    )

    // Top selling products
    const [topProducts] = await db.execute(
      `SELECT 
        p.name,
        p.category,
        SUM(oi.quantity) as total_sold,
        SUM(oi.quantity * oi.price) as revenue
       FROM products p
       LEFT JOIN order_items oi ON p.id = oi.product_id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status = 'delivered'
       WHERE p.is_active = TRUE AND ${dateCondition.replace('created_at', 'o.created_at')}
       GROUP BY p.id, p.name, p.category
       ORDER BY total_sold DESC
       LIMIT 10`
    )

    res.json({
      success: true,
      period,
      summary: salesSummary[0],
      salesByDay,
      topProducts
    })
  } catch (error) {
    next(error)
  }
})

// Get low stock alerts
router.get('/low-stock', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const threshold = parseInt(req.query.threshold) || 5

    const [lowStockProducts] = await db.execute(
      `SELECT id, name, category, stock_quantity, price
       FROM products 
       WHERE stock_quantity <= ? AND is_active = TRUE
       ORDER BY stock_quantity ASC`,
      [threshold]
    )

    res.json({
      success: true,
      products: lowStockProducts,
      threshold
    })
  } catch (error) {
    next(error)
  }
})

// Get order statistics
router.get('/order-stats', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const period = req.query.period || '7' // days

    // Order status distribution
    const [statusDistribution] = await db.execute(
      `SELECT 
        status,
        COUNT(*) as count
       FROM orders 
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY status`,
      [period]
    )

    // Orders by day
    const [ordersByDay] = await db.execute(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as count,
        COALESCE(SUM(total_amount), 0) as revenue
       FROM orders 
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(created_at)
       ORDER BY date DESC`,
      [period]
    )

    // Payment method distribution
    const [paymentDistribution] = await db.execute(
      `SELECT 
        payment_method,
        COUNT(*) as count
       FROM orders 
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY payment_method`,
      [period]
    )

    res.json({
      success: true,
      period: `${period} days`,
      statusDistribution,
      ordersByDay,
      paymentDistribution
    })
  } catch (error) {
    next(error)
  }
})

// Get customer statistics
router.get('/customer-stats', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    // Total customers
    const [totalCustomers] = await db.execute(
      'SELECT COUNT(*) as count FROM users WHERE role = "customer"'
    )

    // New customers this month
    const [newCustomers] = await db.execute(
      `SELECT COUNT(*) as count 
       FROM users 
       WHERE role = "customer" AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`
    )

    // Top customers by order value
    const [topCustomers] = await db.execute(
      `SELECT 
        u.name,
        u.email,
        COUNT(o.id) as order_count,
        COALESCE(SUM(o.total_amount), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON u.id = o.user_id
       WHERE u.role = 'customer'
       GROUP BY u.id, u.name, u.email
       ORDER BY total_spent DESC
       LIMIT 10`
    )

    // Customer registration by month
    const [registrationByMonth] = await db.execute(
      `SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as count
       FROM users 
       WHERE role = 'customer' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY DATE_FORMAT(created_at, '%Y-%m')
       ORDER BY month DESC`
    )

    res.json({
      success: true,
      totalCustomers: totalCustomers[0].count,
      newCustomers: newCustomers[0].count,
      topCustomers,
      registrationByMonth
    })
  } catch (error) {
    next(error)
  }
})

// Get product statistics
router.get('/product-stats', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    // Product categories
    const [categories] = await db.execute(
      `SELECT 
        category,
        COUNT(*) as product_count,
        COALESCE(SUM(stock_quantity), 0) as total_stock
       FROM products 
       WHERE is_active = TRUE AND category IS NOT NULL
       GROUP BY category
       ORDER BY product_count DESC`
    )

    // Products by stock level
    const [stockLevels] = await db.execute(
      `SELECT 
        CASE 
          WHEN stock_quantity = 0 THEN 'Out of Stock'
          WHEN stock_quantity <= 5 THEN 'Low Stock'
          WHEN stock_quantity <= 20 THEN 'Medium Stock'
          ELSE 'High Stock'
        END as stock_level,
        COUNT(*) as count
       FROM products 
       WHERE is_active = TRUE
       GROUP BY stock_level`
    )

    // Best selling products
    const [bestSelling] = await db.execute(
      `SELECT 
        p.name,
        p.category,
        p.price,
        SUM(oi.quantity) as total_sold,
        SUM(oi.quantity * oi.price) as revenue
       FROM products p
       LEFT JOIN order_items oi ON p.id = oi.product_id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.status = 'delivered'
       WHERE p.is_active = TRUE
       GROUP BY p.id, p.name, p.category, p.price
       ORDER BY total_sold DESC
       LIMIT 20`
    )

    res.json({
      success: true,
      categories,
      stockLevels,
      bestSelling
    })
  } catch (error) {
    next(error)
  }
})

// Update admin settings
router.put('/settings', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const settings = req.body

    for (const [key, value] of Object.entries(settings)) {
      await db.execute(
        'INSERT INTO admin_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)',
        [key, value]
      )
    }

    res.json({
      success: true,
      message: 'Settings updated successfully'
    })
  } catch (error) {
    next(error)
  }
})

// Get admin settings
router.get('/settings', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const [settings] = await db.execute(
      'SELECT setting_key, setting_value FROM admin_settings'
    )

    const settingsObj = {}
    settings.forEach(setting => {
      settingsObj[setting.setting_key] = setting.setting_value
    })

    res.json({
      success: true,
      settings: settingsObj
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router