const express = require('express')
const Joi = require('joi')
const db = require('../db')
const { authenticateToken, requireAdmin, optionalAuth } = require('../middleware/auth')

const router = express.Router()

// Validation schemas
const feedbackSchema = Joi.object({
  order_id: Joi.number().integer().positive().allow(null),
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().max(1000).allow(''),
  is_anonymous: Joi.boolean().default(false)
})

// Submit feedback
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    // Validate input
    const { error, value } = feedbackSchema.validate(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const { order_id, rating, comment, is_anonymous } = value
    const userId = req.user.id

    // If order_id is provided, validate it belongs to the user
    if (order_id) {
      const [orders] = await db.execute(
        'SELECT id FROM orders WHERE id = ? AND user_id = ?',
        [order_id, userId]
      )

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found or access denied'
        })
      }
    }

    // Create feedback
    const [result] = await db.execute(
      'INSERT INTO feedback (user_id, order_id, rating, comment, is_anonymous) VALUES (?, ?, ?, ?, ?)',
      [userId, order_id, is_anonymous ? null : userId, rating, comment || null, is_anonymous]
    )

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      feedback_id: result.insertId
    })
  } catch (error) {
    next(error)
  }
})

// Get all feedback (Admin only)
router.get('/admin/all', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const offset = (page - 1) * limit

    // Get total count
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM feedback'
    )
    const totalFeedback = countResult[0].total
    const totalPages = Math.ceil(totalFeedback / limit)

    // Get feedback
    const [feedback] = await db.execute(
      `SELECT f.*, u.name as user_name, u.email as user_email, o.id as order_id
       FROM feedback f
       LEFT JOIN users u ON f.user_id = u.id
       LEFT JOIN orders o ON f.order_id = o.id
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    )

    res.json({
      success: true,
      feedback,
      pagination: {
        currentPage: page,
        totalPages,
        totalFeedback,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

// Get feedback statistics (Admin only)
router.get('/admin/stats', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    // Get overall statistics
    const [overallStats] = await db.execute(
      `SELECT 
        COUNT(*) as total_feedback,
        AVG(rating) as average_rating,
        COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
        COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
        COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
        COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
        COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
       FROM feedback`
    )

    // Get recent feedback
    const [recentFeedback] = await db.execute(
      `SELECT f.*, u.name as user_name, o.id as order_id
       FROM feedback f
       LEFT JOIN users u ON f.user_id = u.id
       LEFT JOIN orders o ON f.order_id = o.id
       ORDER BY f.created_at DESC
       LIMIT 10`
    )

    res.json({
      success: true,
      stats: overallStats[0],
      recent_feedback: recentFeedback
    })
  } catch (error) {
    next(error)
  }
})

// Get user's feedback
router.get('/my-feedback', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const offset = (page - 1) * limit

    // Get total count
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM feedback WHERE user_id = ?',
      [userId]
    )
    const totalFeedback = countResult[0].total
    const totalPages = Math.ceil(totalFeedback / limit)

    // Get feedback
    const [feedback] = await db.execute(
      `SELECT f.*, o.id as order_id
       FROM feedback f
       LEFT JOIN orders o ON f.order_id = o.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    )

    res.json({
      success: true,
      feedback,
      pagination: {
        currentPage: page,
        totalPages,
        totalFeedback,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

// Update feedback
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const feedbackId = parseInt(req.params.id)
    const { rating, comment } = req.body
    const userId = req.user.id

    if (isNaN(feedbackId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid feedback ID'
      })
    }

    // Check if feedback exists and belongs to user
    const [feedback] = await db.execute(
      'SELECT id FROM feedback WHERE id = ? AND user_id = ?',
      [feedbackId, userId]
    )

    if (feedback.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found or access denied'
      })
    }

    // Validate input
    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      })
    }

    // Update feedback
    const updateFields = []
    const updateValues = []

    if (rating !== undefined) {
      updateFields.push('rating = ?')
      updateValues.push(rating)
    }

    if (comment !== undefined) {
      updateFields.push('comment = ?')
      updateValues.push(comment)
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      })
    }

    updateValues.push(feedbackId)

    await db.execute(
      `UPDATE feedback SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    )

    res.json({
      success: true,
      message: 'Feedback updated successfully'
    })
  } catch (error) {
    next(error)
  }
})

// Delete feedback
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const feedbackId = parseInt(req.params.id)
    const userId = req.user.id

    if (isNaN(feedbackId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid feedback ID'
      })
    }

    // Check if feedback exists and belongs to user
    const [feedback] = await db.execute(
      'SELECT id FROM feedback WHERE id = ? AND user_id = ?',
      [feedbackId, userId]
    )

    if (feedback.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found or access denied'
      })
    }

    // Delete feedback
    await db.execute(
      'DELETE FROM feedback WHERE id = ?',
      [feedbackId]
    )

    res.json({
      success: true,
      message: 'Feedback deleted successfully'
    })
  } catch (error) {
    next(error)
  }
})

// Get public feedback (for product pages)
router.get('/public', optionalAuth, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const offset = (page - 1) * limit

    // Get total count
    const [countResult] = await db.execute(
      'SELECT COUNT(*) as total FROM feedback WHERE is_anonymous = FALSE'
    )
    const totalFeedback = countResult[0].total
    const totalPages = Math.ceil(totalFeedback / limit)

    // Get feedback
    const [feedback] = await db.execute(
      `SELECT f.rating, f.comment, f.created_at, u.name as user_name
       FROM feedback f
       LEFT JOIN users u ON f.user_id = u.id
       WHERE f.is_anonymous = FALSE
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    )

    res.json({
      success: true,
      feedback,
      pagination: {
        currentPage: page,
        totalPages,
        totalFeedback,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router