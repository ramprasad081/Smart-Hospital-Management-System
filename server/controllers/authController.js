import { User } from '../models/userModel.js'
import { signToken } from '../utils/jwt.js'
import { sendSuccess, sendError } from '../utils/apiResponse.js'

/**
 * Helper to safely shape user payload for client responses.
 * Guarantees password hash and sensitive internal fields are never exposed.
 */
function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

/**
 * Patient Public Registration
 * POST /api/auth/register
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body

    // 1. Validate required inputs
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return sendError(res, {
        statusCode: 400,
        message: 'Name is required and must be at least 2 characters long.',
      })
    }

    if (!email || typeof email !== 'string') {
      return sendError(res, {
        statusCode: 400,
        message: 'A valid email address is required.',
      })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const normalizedEmail = email.trim().toLowerCase()
    if (!emailRegex.test(normalizedEmail)) {
      return sendError(res, {
        statusCode: 400,
        message: 'Please provide a valid email format (e.g., user@example.com).',
      })
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return sendError(res, {
        statusCode: 400,
        message: 'Password is required and must be at least 6 characters long.',
      })
    }

    // 2. Prevent privilege escalation (Requirement 7)
    // Users cannot assign themselves admin (or doctor) during public registration
    if (role && role.trim().toLowerCase() !== 'patient') {
      return sendError(res, {
        statusCode: 400,
        message:
          'Assigning administrative or staff roles during public registration is strictly prohibited. Public registration is only available for patients.',
      })
    }

    // 3. Check for existing duplicate email (Requirement 9)
    const existingUser = await User.findOne({ email: normalizedEmail })
    if (existingUser) {
      return sendError(res, {
        statusCode: 409,
        message: 'An account with this email address already exists. Please log in.',
      })
    }

    // 4. Create user with strictly enforced 'patient' role
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'patient',
    })

    // 5. Generate authentication token
    const token = signToken({
      userId: newUser._id,
      role: newUser.role,
    })

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Registration successful. Welcome to MediCare Connect!',
      data: {
        token,
        user: sanitizeUser(newUser),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * User Login
 * POST /api/auth/login
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body

    // 1. Validate inputs
    if (!email || !password) {
      return sendError(res, {
        statusCode: 400,
        message: 'Email and password are required.',
      })
    }

    const normalizedEmail = String(email).trim().toLowerCase()

    // 2. Look up user by email and explicitly include password field
    const user = await User.findOne({ email: normalizedEmail }).select('+password')

    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: 'Invalid email or password.',
      })
    }

    // 3. Verify password hash using bcrypt
    const isPasswordValid = await user.comparePassword(String(password))
    if (!isPasswordValid) {
      return sendError(res, {
        statusCode: 401,
        message: 'Invalid email or password.',
      })
    }

    // 4. Verify account is active
    if (user.isActive === false) {
      return sendError(res, {
        statusCode: 403,
        message: 'Your account has been deactivated. Please contact an administrator.',
      })
    }

    // 5. Generate token
    const token = signToken({
      userId: user._id,
      role: user.role,
    })

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Login successful.',
      data: {
        token,
        user: sanitizeUser(user),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * Get Current Authenticated User Profile
 * GET /api/auth/me
 */
export async function getMe(req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile retrieved successfully.',
    data: {
      user: sanitizeUser(req.user),
    },
  })
}

/**
 * Logout
 * POST /api/auth/logout
 */
export async function logout(_req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully. Please clear client-stored session token.',
  })
}
