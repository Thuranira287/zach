const express = require('express')
const Joi = require('joi')
const db = require('../db')
const { authenticateToken, requireAdmin, optionalAuth } = require('../middleware/auth')

const router = express.Router()

// Validation schemas
const productSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  description: Joi.string().allow(''),
  price: Joi.number().positive().required(),
  original_price: Joi.number().positive().allow(null),
  stock_quantity: Joi.number().integer().min(0).required(),
  category: Joi.string().allow(''),
  sku: Joi.string().allow(''),
  weight: Joi.string().allow(''),
  image_url: Joi.string().uri().allow('')
})

// Get all products with pagination and search
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 12
    const search = req.query.search || ''
    const category = req.query.category || ''
    const minPrice = parseFloat(req.query.min_price) || 0
    const maxPrice = parseFloat(req.query.max_price) || 999999
    const sortBy = req.query.sort_by || 'created_at'
    const sortOrder = req.query.sort_order || 'DESC'

    const offset = (page - 1) * limit

    // Build WHERE clause
    let whereClause = 'WHERE is_active = TRUE'
    const params = []

    if (search) {
      whereClause += ' AND (name LIKE ? OR description LIKE ?)'
      params.push(`%${search}%`, `%${search}%`)
    }

    if (category) {
      whereClause += ' AND category = ?'
      params.push(category)
    }

    whereClause += ' AND price >= ? AND price <= ?'
    params.push(minPrice, maxPrice)

    // Validate sort parameters
    const allowedSortFields = ['name', 'price', 'created_at', 'average_rating']
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at'
    const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC'

    // Get total count
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM products ${whereClause}`,
      params
    )
    const totalProducts = countResult[0].total
    const totalPages = Math.ceil(totalProducts / limit)

    // Get products
    const [products] = await db.execute(
      `SELECT id, name, description, price, original_price, stock_quantity, category, sku, weight, image_url, average_rating, review_count, created_at 
       FROM products ${whereClause} 
       ORDER BY ${sortField} ${order} 
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )

    res.json({
      success: true,
      products,
      pagination: {
        currentPage: page,
        totalPages,
        totalProducts,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

// Get product by ID
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id)

    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      })
    }

    const [products] = await db.execute(
      'SELECT * FROM products WHERE id = ? AND is_active = TRUE',
      [productId]
    )

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      })
    }

    res.json({
      success: true,
      product: products[0]
    })
  } catch (error) {
    next(error)
  }
})

// Create new product (Admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    // Validate input
    const { error, value } = productSchema.validate(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const { name, description, price, original_price, stock_quantity, category, sku, weight, image_url } = value

    // Check if SKU already exists (if provided)
    if (sku) {
      const [existingProducts] = await db.execute(
        'SELECT id FROM products WHERE sku = ?',
        [sku]
      )

      if (existingProducts.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Product with this SKU already exists'
        })
      }
    }

    // Create product
    const [result] = await db.execute(
      'INSERT INTO products (name, description, price, original_price, stock_quantity, category, sku, weight, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, description, price, original_price, stock_quantity, category, sku, weight, image_url]
    )

    // Get created product
    const [products] = await db.execute(
      'SELECT * FROM products WHERE id = ?',
      [result.insertId]
    )

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: products[0]
    })
  } catch (error) {
    next(error)
  }
})

// Update product (Admin only)
router.put('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id)

    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      })
    }

    // Check if product exists
    const [existingProducts] = await db.execute(
      'SELECT id FROM products WHERE id = ?',
      [productId]
    )

    if (existingProducts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      })
    }

    // Validate input
    const { error, value } = productSchema.validate(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const { name, description, price, original_price, stock_quantity, category, sku, weight, image_url } = value

    // Check if SKU already exists (if provided and different from current)
    if (sku) {
      const [existingProducts] = await db.execute(
        'SELECT id FROM products WHERE sku = ? AND id != ?',
        [sku, productId]
      )

      if (existingProducts.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Product with this SKU already exists'
        })
      }
    }

    // Update product
    await db.execute(
      'UPDATE products SET name = ?, description = ?, price = ?, original_price = ?, stock_quantity = ?, category = ?, sku = ?, weight = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, description, price, original_price, stock_quantity, category, sku, weight, image_url, productId]
    )

    // Get updated product
    const [products] = await db.execute(
      'SELECT * FROM products WHERE id = ?',
      [productId]
    )

    res.json({
      success: true,
      message: 'Product updated successfully',
      product: products[0]
    })
  } catch (error) {
    next(error)
  }
})

// Delete product (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id)

    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      })
    }

    // Check if product exists
    const [existingProducts] = await db.execute(
      'SELECT id FROM products WHERE id = ?',
      [productId]
    )

    if (existingProducts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      })
    }

    // Soft delete (set is_active to false)
    await db.execute(
      'UPDATE products SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [productId]
    )

    res.json({
      success: true,
      message: 'Product deleted successfully'
    })
  } catch (error) {
    next(error)
  }
})

// Get product categories
router.get('/categories/list', async (req, res, next) => {
  try {
    const [categories] = await db.execute(
      'SELECT DISTINCT category FROM products WHERE is_active = TRUE AND category IS NOT NULL AND category != "" ORDER BY category'
    )

    res.json({
      success: true,
      categories: categories.map(row => row.category)
    })
  } catch (error) {
    next(error)
  }
})

// Update product stock (Admin only)
router.patch('/:id/stock', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const productId = parseInt(req.params.id)
    const { stock_quantity } = req.body

    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      })
    }

    if (typeof stock_quantity !== 'number' || stock_quantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock quantity must be a non-negative number'
      })
    }

    // Update stock
    await db.execute(
      'UPDATE products SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [stock_quantity, productId]
    )

    res.json({
      success: true,
      message: 'Stock updated successfully'
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router