import { app } from './app'
import { connectToDatabase, disconnectFromDatabase } from './config/db'
import { env } from './config/env'

async function start(): Promise<void> {
  // Connect before listening: a server that answers requests without a database is a trap.
  await connectToDatabase()

  const server = app.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`)
  })

  const shutdown = (signal: string): void => {
    console.log(`${signal} received, shutting down`)
    server.close(() => {
      void disconnectFromDatabase()
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

start().catch((error: unknown) => {
  console.error('Failed to start the server:', error)
  process.exitCode = 1
})
