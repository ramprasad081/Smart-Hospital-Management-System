import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env from server directory
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const requiredEnvVars = ['MONGODB_URI']
const missing = requiredEnvVars.filter((key) => !process.env[key])

if (missing.length > 0) {
  console.warn(
    `[Config Warning] Missing required environment variable(s): ${missing.join(', ')}.\n` +
      'Please verify your server/.env file contains a valid MONGODB_URI.',
  )
}

if (process.env.NODE_ENV === 'production') {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET === 'medicare-connect-dev-secret-key-change-in-production'
  ) {
    console.warn(
      '[Security Warning] In production, JWT_SECRET should be configured with a strong, random key in environment variables.',
    )
  }
}

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/medicare-connect',
  JWT_SECRET: process.env.JWT_SECRET || 'medicare-connect-dev-secret-key-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
}

