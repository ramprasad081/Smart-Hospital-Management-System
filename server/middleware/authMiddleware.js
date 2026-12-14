import { verifyToken } from '../utils/jwt.js'
import { User } from '../models/userModel.js'
import { sendError } from '../utils/apiResponse.js'

/**
 * Middleware to authenticate requests via Bearer JWT.
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, {
        statusCode: 401,
        message: 'Authentication token is required. Please provide a Bearer token.',
      })
    }

    const token = authHeader.split(' ')[1]
    if (!token) {
      return sendError(res, {
        statusCode: 401,
        message: 'Malformed authorization token format.',
      })
    }

    let decoded
    try {
      decoded = verifyToken(token)
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return sendError(res, {
          statusCode: 401,
          message: 'Authentication token has expired. Please log in again.',
        })
      }
      return sendError(res, {
        statusCode: 401,
        message: 'Invalid or tampered authentication token.',
      })
    }

    const user = await User.findById(decoded.userId)
    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: 'User account associated with this token no longer exists.',
      })
    }

    if (user.isActive === false) {
      return sendError(res, {
        statusCode: 403,
        message: 'Your account has been deactivated. Please contact an administrator.',
      })
    }

    // Attach user document (safe representation without password) to request
    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Middleware factory for role-based authorization.
 * @param  {...string} roles Allowed roles ('patient', 'doctor', 'admin')
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, {
        statusCode: 401,
        message: 'Authentication required prior to authorization check.',
      })
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: 403,
        message: `Forbidden: Access requires one of the following roles: [${roles.join(', ')}]. Current role: '${req.user.role}'.`,
      })
    }

    next()
  }
}
