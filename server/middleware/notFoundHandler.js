import { sendError } from '../utils/apiResponse.js'

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Cannot ${req.method} ${req.originalUrl} - Route not found`,
  })
}
