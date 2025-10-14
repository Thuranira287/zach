const jwt = require('jsonwebtoken')
const db = require('../db')

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    
    // Get user from database to ensure they still exist
    const [users] = await db.execute(
      'SELECT id, name, email, role, phone, address, city FROM users WHERE id = ?',
      [decoded.userId]
    )

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      })
    }

    req.user = users[0]
    next()
  } catch (error) {
    console.error('Token verification error:', error)
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token'
    })
  }
}

// Check if user has admin or staff role
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    })
  }

  if (req.user.role !== 'admin' && req.user.role !== 'staff') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    })
  }

  next()
}

// Check if user has admin role only
const requireSuperAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    })
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Super admin access required'
    })
  }

  next()
}

// Optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    req.user = null
    return next()
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    
    const [users] = await db.execute(
      'SELECT id, name, email, role, phone, address, city FROM users WHERE id = ?',
      [decoded.userId]
    )

    if (users.length > 0) {
      req.user = users[0]
    } else {
      req.user = null
    }
  } catch (error) {
    req.user = null
  }

  next()
}

module.exports = {
  authenticateToken,
  requireAdmin,
  requireSuperAdmin,
  optionalAuth
}