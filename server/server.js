import express from 'express'
import cors from 'cors'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import apiRoutes from './routes/index.js'
import { notFoundHandler } from './middleware/notFoundHandler.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
const clientBuildPath = fileURLToPath(new URL('../dist', import.meta.url))
const clientIndexPath = path.join(clientBuildPath, 'index.html')

// 1. CORS Configuration: Strict Origin Control (Requirement 5)
const configuredOrigins = (env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true)
      }

      // Allow explicitly configured origins
      if (configuredOrigins.includes(origin)) {
        return callback(null, true)
      }

      // In non-production environments, allow any localhost or 127.0.0.1 port (e.g. 5173, 5174, 5175, etc.)
      if (env.NODE_ENV !== 'production') {
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true)
        }
      }

      return callback(new Error(`CORS blocked for origin: ${origin}`))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
)

// 2. Request Parsers
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 3. API Routes
app.use('/api', apiRoutes)

// 4. Serve the built frontend and support client-side routes
if (existsSync(clientIndexPath)) {
  app.use(express.static(clientBuildPath))
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res, next) => {
    if (!req.accepts('html')) {
      return next()
    }

    return res.sendFile(clientIndexPath, (error) => {
      if (error) {
        next(error)
      }
    })
  })
}

// 5. Fallback and Centralized Error Handling
app.use(notFoundHandler)
app.use(errorHandler)

// 6. Server Lifecycle & DB Connection
let server = null

async function bootstrap() {
  try {
    // Attempt database connection
    await connectDB()
  } catch (dbError) {
    console.error('[Bootstrap Warning] Starting server without active MongoDB connection:', dbError.message)
  }

  server = app.listen(env.PORT, () => {
    console.info(`[Server Ready] MediCare Connect API running on http://localhost:${env.PORT}`)
    console.info(`[Environment] Mode: ${env.NODE_ENV}`)
    console.info(`[Client Allowed] ${env.CLIENT_URL}`)
  })
}

// Graceful Shutdown
function handleShutdown(signal) {
  console.info(`[Shutdown] Received ${signal}. Closing HTTP server...`)
  if (server) {
    server.close(() => {
      console.info('[Shutdown] HTTP server closed.')
      process.exit(0)
    })
  } else {
    process.exit(0)
  }
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'))
process.on('SIGINT', () => handleShutdown('SIGINT'))

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  bootstrap()
}

export default app
