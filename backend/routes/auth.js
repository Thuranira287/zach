const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const Joi = require('joi')
const db = require('../db')
const { authenticateToken } = require('../middleware/auth')

const router = express.Router()

// Validation schemas
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/).required(),
  password: Joi.string().min(6).required(),
  address: Joi.string().allow(''),
  city: Joi.string().allow('')
})

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
})

// Register new user
router.post('/register', async (req, res, next) => {
  try {
    // Validate input
    const { error, value } = registerSchema.validate(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const { name, email, phone, password, address, city } = value

    // Check if user already exists
    const [existingUsers] = await db.execute(
      'SELECT id FROM users WHERE email = ? OR phone = ?',
      [email, phone]
    )

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or phone already exists'
      })
    }

    // Hash password
    const saltRounds = 10
    const hashedPassword = await bcrypt.hash(password, saltRounds)

    // Create user
    const [result] = await db.execute(
      'INSERT INTO users (name, email, phone, password, address, city) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, phone, hashedPassword, address || null, city || null]
    )

    // Get created user (without password)
    const [users] = await db.execute(
      'SELECT id, name, email, phone, role, address, city, created_at FROM users WHERE id = ?',
      [result.insertId]
    )

    // Generate JWT token
    const token = jwt.sign(
      { userId: users[0].id, email: users[0].email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: users[0]
    })
  } catch (error) {
    next(error)
  }
})

// Login user
router.post('/login', async (req, res, next) => {
  try {
    // Validate input
    const { error, value } = loginSchema.validate(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      })
    }

    const { email, password } = value

    // Find user by email
    const [users] = await db.execute(
      'SELECT id, name, email, phone, password, role, address, city, is_active FROM users WHERE email = ?',
      [email]
    )

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    const user = users[0]

    // Check if user is active
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      })
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )

    // Remove password from response
    delete user.password

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user
    })
  } catch (error) {
    next(error)
  }
})

// Get user profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    res.json({
      success: true,
      user: req.user
    })
  } catch (error) {
    next(error)
  }
})

// Update user profile
router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    const { name, phone, address, city } = req.body
    const userId = req.user.id

    // Update user profile
    await db.execute(
      'UPDATE users SET name = ?, phone = ?, address = ?, city = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, phone, address, city, userId]
    )

    // Get updated user
    const [users] = await db.execute(
      'SELECT id, name, email, phone, role, address, city, created_at FROM users WHERE id = ?',
      [userId]
    )

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: users[0]
    })
  } catch (error) {
    next(error)
  }
})

// Change password
router.put('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body
    const userId = req.user.id

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      })
    }

    // Get current password hash
    const [users] = await db.execute(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    )

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, users[0].password)
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      })
    }

    // Hash new password
    const saltRounds = 10
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds)

    // Update password
    await db.execute(
      'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashedNewPassword, userId]
    )

    res.json({
      success: true,
      message: 'Password changed successfully'
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router