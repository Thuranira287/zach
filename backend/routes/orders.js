const express = require('express')
const Joi = require('joi')
const db = require('../db')
const { authenticateToken, requireAdmin } = require('../middleware/auth')

const router = express.Router()

// Validation schemas
const orderSchema = Joi.object({
  items: Joi.array().items(
    Joi.object({
      product_id: Joi.number().integer().positive().required(),
      quantity: Joi.number().integer().positive().required(),
      price: Joi.number().positive().required()
    })
  ).min(1).required(),
  delivery_address: Joi.string().min(10).required(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).required(),
  notes: Joi.string().allow(''),
  payment_method: Joi.string().valid('mpesa', 'cash').default('mpesa')
})

// Create new order
router.post('/', authenticateToken, async (req, res, next) => {
  const connection = await db.getConnection()
  
  try {
    await connection.beginTransaction()

    // Validate input
    const { error, value } = orderSchema.validate(req.body)
    if (error) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const { items, delivery_address, phone, notes, payment_method } = value
    const userId = req.user.id

    // Calculate total amount
    let totalAmount = 0
    const orderItems = []

    // Validate products and calculate total
    for (const item of items) {
      const [products] = await connection.execute(
        'SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND is_active = TRUE',
        [item.product_id]
      )

      if (products.length === 0) {
        await connection.rollback()
        return res.status(400).json({
          success: false,
          message: `Product with ID ${item.product_id} not found`
        })
      }

      const product = products[0]

      if (product.stock_quantity < item.quantity) {
        await connection.rollback()
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}`
        })
      }

      if (product.price !== item.price) {
        await connection.rollback()
        return res.status(400).json({
          success: false,
          message: `Price mismatch for ${product.name}. Expected: ${product.price}`
        })
      }

      const itemTotal = item.price * item.quantity
      totalAmount += itemTotal

      orderItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price,
        product_name: product.name
      })
    }

    // Create order
    const [orderResult] = await connection.execute(
      'INSERT INTO orders (user_id, total_amount, delivery_address, phone, notes, payment_method) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, totalAmount, delivery_address, phone, notes || null, payment_method]
    )

    const orderId = orderResult.insertId

    // Create order items and update stock
    for (const item of orderItems) {
      // Insert order item
      await connection.execute(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, item.price]
      )

      // Update product stock
      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [item.quantity, item.product_id]
      )
    }

    await connection.commit()

    // Get created order with items
    const [orders] = await connection.execute(
      `SELECT o.*, u.name as customer_name, u.email as customer_email
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [orderId]
    )

    const [orderItemsResult] = await connection.execute(
      `SELECT oi.*, p.name as product_name, p.image_url
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [orderId]
    )

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order: {
        ...orders[0],
        items: orderItemsResult
      }
    })
  } catch (error) {
    await connection.rollback()
    next(error)
  } finally {
    connection.release()
  }
})

// Get user's orders
router.get('/my-orders', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const status = req.query.status || ''
    const offset = (page - 1) * limit

    let whereClause = 'WHERE o.user_id = ?'
    const params = [userId]

    if (status) {
      whereClause += ' AND o.status = ?'
      params.push(status)
    }

    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM orders o ${whereClause}`,
      params
    )
    const totalOrders = countResult[0].total
    const totalPages = Math.ceil(totalOrders / limit)

    // Get orders
    const [orders] = await db.execute(
      `SELECT o.*, 
              COUNT(oi.id) as item_count,
              GROUP_CONCAT(p.name SEPARATOR ', ') as product_names
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       LEFT JOIN products p ON oi.product_id = p.id
       ${whereClause}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )

    res.json({
      success: true,
      orders,
      pagination: {
        currentPage: page,
        totalPages,
        totalOrders,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

// Get order by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.id)
    const userId = req.user.id

    if (isNaN(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      })
    }

    // Get order
    const [orders] = await db.execute(
      `SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ? AND (o.user_id = ? OR ? IN (SELECT id FROM users WHERE role IN ('admin', 'staff')))`,
      [orderId, userId, userId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    // Get order items
    const [orderItems] = await db.execute(
      `SELECT oi.*, p.name as product_name, p.image_url, p.category
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [orderId]
    )

    res.json({
      success: true,
      order: {
        ...orders[0],
        items: orderItems
      }
    })
  } catch (error) {
    next(error)
  }
})

// Update order status (Admin only)
router.patch('/:id/status', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.id)
    const { status } = req.body

    if (isNaN(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      })
    }

    const validStatuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      })
    }

    // Check if order exists
    const [orders] = await db.execute(
      'SELECT id, status FROM orders WHERE id = ?',
      [orderId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    // Update order status
    await db.execute(
      'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, orderId]
    )

    res.json({
      success: true,
      message: 'Order status updated successfully'
    })
  } catch (error) {
    next(error)
  }
})

// Get all orders (Admin only)
router.get('/admin/all', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const status = req.query.status || ''
    const search = req.query.search || ''
    const offset = (page - 1) * limit

    let whereClause = 'WHERE 1=1'
    const params = []

    if (status) {
      whereClause += ' AND o.status = ?'
      params.push(status)
    }

    if (search) {
      whereClause += ' AND (u.name LIKE ? OR u.email LIKE ? OR o.id LIKE ?)'
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }

    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total 
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ${whereClause}`,
      params
    )
    const totalOrders = countResult[0].total
    const totalPages = Math.ceil(totalOrders / limit)

    // Get orders
    const [orders] = await db.execute(
      `SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )

    res.json({
      success: true,
      orders,
      pagination: {
        currentPage: page,
        totalPages,
        totalOrders,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

// Cancel order
router.patch('/:id/cancel', authenticateToken, async (req, res, next) => {
  const connection = await db.getConnection()
  
  try {
    await connection.beginTransaction()

    const orderId = parseInt(req.params.id)
    const userId = req.user.id

    if (isNaN(orderId)) {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      })
    }

    // Check if order exists and belongs to user
    const [orders] = await connection.execute(
      'SELECT id, status, user_id FROM orders WHERE id = ?',
      [orderId]
    )

    if (orders.length === 0) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    const order = orders[0]

    if (order.user_id !== userId) {
      await connection.rollback()
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    if (order.status === 'cancelled') {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: 'Order is already cancelled'
      })
    }

    if (order.status === 'delivered') {
      await connection.rollback()
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel delivered order'
      })
    }

    // Update order status
    await connection.execute(
      'UPDATE orders SET status = "cancelled", updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [orderId]
    )

    // Restore stock
    const [orderItems] = await connection.execute(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      [orderId]
    )

    for (const item of orderItems) {
      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?',
        [item.quantity, item.product_id]
      )
    }

    await connection.commit()

    res.json({
      success: true,
      message: 'Order cancelled successfully'
    })
  } catch (error) {
    await connection.rollback()
    next(error)
  } finally {
    connection.release()
  }
})

module.exports = router