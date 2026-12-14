import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { sendSuccess } from '../utils/apiResponse.js'

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getHealth(_req, res) {
  const dbStateCode = mongoose.connection.readyState
  const dbStatus = DB_STATES[dbStateCode] || 'unknown'

  return sendSuccess(res, {
    statusCode: 200,
    status: 'ok',
    message: 'MediCare Connect API is operational',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    environment: env.NODE_ENV,
    database: {
      status: dbStatus,
      name: mongoose.connection.name || null,
    },
  })
}
