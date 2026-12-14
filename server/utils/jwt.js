import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

/**
 * Generate a JWT token with user identity payload.
 * Secrets and expiration configured via environment variables.
 * @param {object} payload
 * @returns {string} signed JWT
 */
export function signToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  })
}

/**
 * Verifies a JWT token using server secret.
 * @param {string} token
 * @returns {object} decoded token payload
 */
export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET)
}
