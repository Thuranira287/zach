const errorHandler = (err, req, res, next) => {
  console.error('Error:', err)

  // Default error
  let error = {
    success: false,
    message: err.message || 'Internal Server Error',
    statusCode: err.statusCode || 500
  }

  // MySQL errors
  if (err.code === 'ER_DUP_ENTRY') {
    error.message = 'Duplicate entry. This record already exists.'
    error.statusCode = 400
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    error.message = 'Referenced record not found.'
    error.statusCode = 400
  }

  if (err.code === 'ER_BAD_FIELD_ERROR') {
    error.message = 'Invalid field in query.'
    error.statusCode = 400
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token.'
    error.statusCode = 401
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired.'
    error.statusCode = 401
  }

  // Validation errors
  if (err.isJoi) {
    error.message = err.details[0].message
    error.statusCode = 400
  }

  // Multer errors (file upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    error.message = 'File too large. Maximum size is 10MB.'
    error.statusCode = 400
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    error.message = 'Unexpected field in file upload.'
    error.statusCode = 400
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && error.statusCode === 500) {
    error.message = 'Something went wrong!'
  }

  res.status(error.statusCode).json(error)
}

module.exports = errorHandler