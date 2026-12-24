import { Server } from 'socket.io'
import cookieParser from 'cookie-parser'
import { SANDBOX_COOKIE_NAME } from './config/workspace.js'
import { getSandboxWorkspace, getSharedDemoWorkspace } from './services/workspace.service.js'
import { scan } from './services/simulation.js'
import { cleanExpired } from './services/sandbox.service.js'

// Sockets carry refresh notifications only. REST repeats the ownership check for every read.
export function attachRealtime(server) {
  const io = new Server(server, {
    maxHttpBufferSize: 4096,
    allowRequest: (req, done) => done(null, req.headers.origin === process.env.CLIENT_URL),
  })
  io.engine.use(cookieParser())
  io.use(async (socket, next) => {
    try {
      const token = socket.request.cookies[SANDBOX_COOKIE_NAME]
      const workspace =
        token === undefined ? await getSharedDemoWorkspace() : await getSandboxWorkspace(token)
      if (!workspace) return next(new Error('Session unavailable'))
      socket.data.workspace = workspace
      next()
    } catch {
      next(new Error('Service unavailable'))
    }
  })

  const busy = new Set()
  async function refresh(id) {
    if (busy.has(id)) return
    busy.add(id)
    try {
      if (await scan(id)) io.to(id).emit('scan')
    } catch (error) {
      console.error('Simulation scan failed', error.code || error.name)
    } finally {
      busy.delete(id)
    }
  }

  io.on('connection', (socket) => {
    const { id } = socket.data.workspace
    socket.join(id)
    refresh(id)
  })
  const ticker = setInterval(() => {
    const active = new Set()
    for (const socket of io.sockets.sockets.values()) {
      const { id, expiresAt } = socket.data.workspace
      if (expiresAt && expiresAt <= new Date()) {
        socket.emit('expired')
        socket.disconnect(true)
      } else if (socket.data.workspace.role) {
        const token = socket.request.cookies[SANDBOX_COOKIE_NAME]
        getSandboxWorkspace(token)
          .then((valid) => {
            if (valid) refresh(id)
            else {
              socket.emit('expired')
              socket.disconnect(true)
            }
          })
          .catch(() => socket.disconnect(true))
      } else active.add(id)
    }
    for (const id of active) refresh(id)
  }, 5000)
  const clean = () =>
    cleanExpired().catch((error) => console.error('Cleanup failed', error.code || error.name))
  const cleanup = setInterval(clean, 60_000)
  clean()
  return () => {
    clearInterval(ticker)
    clearInterval(cleanup)
    io.close()
  }
}
