import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDB() {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in the server environment')
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI)
    console.info(`[Database] MongoDB connected successfully: ${conn.connection.host}/${conn.connection.name}`)

    mongoose.connection.on('error', (err) => {
      console.error('[Database Error]', err)
    })

    mongoose.connection.on('disconnected', () => {
      console.warn('[Database Warning] MongoDB disconnected')
    })

    return conn
  } catch (error) {
    console.error(`[Database Connection Failure] Unable to connect to MongoDB at ${env.MONGODB_URI}:`, error.message)
    // Re-throw or let the application decide how to handle
    throw error
  }
}
