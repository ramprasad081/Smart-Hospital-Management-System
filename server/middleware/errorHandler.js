import { env } from '../config/env.js'
import { sendError } from '../utils/apiResponse.js'

export function errorHandler(err, _req, res, _next) {
  // In development, log full trace for diagnostics
  if (env.NODE_ENV !== 'test') {
    console.error('[Error Handled]', err.name, err.message)
  }

  // Handle MongoDB duplicate key error (E11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field'
    return sendError(res, {
      statusCode: 409,
      message: `An account with this ${field} already exists.`,
    })
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const validationErrors = Object.values(err.errors || {}).map((e) => e.message)
    return sendError(res, {
      statusCode: 400,
      message: validationErrors[0] || 'Validation failed.',
      errors: validationErrors,
    })
  }

  // Handle JWT errors if passed through
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, {
      statusCode: 401,
      message: 'Invalid authorization token.',
    })
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, {
      statusCode: 401,
      message: 'Authorization token has expired.',
    })
  }

  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal Server Error'

  return sendError(res, {
    statusCode,
    message,
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}
