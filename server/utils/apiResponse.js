/**
 * Sends a standardized success JSON response.
 * @param {import('express').Response} res
 * @param {object} options
 */
export function sendSuccess(
  res,
  { statusCode = 200, message = 'Success', data = null, ...extra } = {},
) {
  const payload = {
    success: true,
    message,
    ...(data !== null ? { data } : {}),
    ...extra,
  }
  return res.status(statusCode).json(payload)
}

/**
 * Sends a standardized error JSON response.
 * @param {import('express').Response} res
 * @param {object} options
 */
export function sendError(
  res,
  { statusCode = 500, message = 'Internal Server Error', errors = null } = {},
) {
  const payload = {
    success: false,
    message,
    ...(errors !== null ? { errors } : {}),
  }
  return res.status(statusCode).json(payload)
}
