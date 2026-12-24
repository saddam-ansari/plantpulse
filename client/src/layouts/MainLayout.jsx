import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { request, useResource } from '../api'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import '../plant.css'

const cache = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: 3000,
      refetchInterval: 30000,
    },
  },
})

function Plant() {
  const [online, setOnline] = useState(false)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [stale, setStale] = useState(false)
  const [message, setMessage] = useState('')
  const query = useResource('overview')
  const plant = query.data?.data
  const writable = plant?.workspace.type === 'SANDBOX'
  const workspaceId = plant?.workspace.id
  const scannedAt = plant?.workspace.scannedAt
  const running = plant?.workspace.running
  // A healthy socket alone does not prove that the scan loop is writing samples.
  useEffect(() => {
    function check() {
      setStale(!!running && (!scannedAt || Date.now() - Date.parse(scannedAt) > 15000))
    }
    check()
    const monitor = setInterval(check, 5000)
    return () => clearInterval(monitor)
  }, [scannedAt, running])

  useEffect(() => {
    // Subscribe after the first snapshot. An earlier scan notification could be
    // merged into a still-pending overview request and leave the initial data stale.
    if (!workspaceId) return
    const socket = io({ transports: ['websocket'] })
    const refresh = () => cache.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'account' })
    socket.on('connect', () => {
      setOnline(true)
      refresh()
    })
    socket.on('disconnect', () => setOnline(false))
    socket.on('scan', refresh)
    socket.on('expired', refresh)
    socket.on('connect_error', () => {
      setOnline(false)
      if (!socket.active) refresh()
    })
    const changed = (e) => {
      if (e.key === 'plantpulse-workspace') window.location.reload()
    }
    window.addEventListener('storage', changed)
    return () => {
      socket.disconnect()
      window.removeEventListener('storage', changed)
    }
  }, [workspaceId])

  async function run(path, method, body, switchWorkspace = false) {
    setBusy(true)
    setMessage('')
    try {
      const response = await request(path, method, body)
      if (switchWorkspace) {
        cache.clear()
        try {
          localStorage.setItem('plantpulse-workspace', String(Date.now()))
        } catch {
          /* storage disabled */
        }
        window.location.reload()
      } else {
        await cache.invalidateQueries()
      }
      return response.data
    } catch (err) {
      setMessage(err.message)
      if (err.status === 401) query.refetch()
      throw err
    } finally {
      setBusy(false)
    }
  }
  if (!plant || query.isError)
    return (
      <main className="console splash">
        <Link className="accent" to="/">
          ← PlantPulse
        </Link>
        <h1>{query.error?.message ?? 'Connecting to plant…'}</h1>
        {query.isError && (
          <div className="row">
            <button onClick={() => query.refetch()}>Retry</button>
            {query.error.status === 401 && (
              <button
                className="primary"
                onClick={() => run('workspaces/sandbox', 'DELETE', null, true).catch(() => {})}
              >
                Return to demo
              </button>
            )}
          </div>
        )}
        {message && <p role="alert">{message}</p>}
      </main>
    )

  return (
    <div className="console">
      <Sidebar open={open} close={() => setOpen(false)} alarms={plant.openAlarms} />
      <div className="workspace">
        <Topbar {...{ plant, online, writable, run, busy, stale }} showMenu={() => setOpen(true)} />
        <main>
          {stale && (
            <div role="status" className="notice">
              Waiting for a fresh scan. Displayed values are the last recorded samples.
            </div>
          )}
          {message && (
            <div className="row spread notice" role="alert">
              {message}
              <button onClick={() => setMessage('')}>Dismiss</button>
            </div>
          )}
          <Suspense fallback={<p role="status">Loading module…</p>}>
            <Outlet context={{ plant, writable, run, busy, online }} />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default function MainLayout() {
  return (
    <QueryClientProvider client={cache}>
      <Plant />
    </QueryClientProvider>
  )
}
