import { useQuery } from '@tanstack/react-query'
import { useOutletContext } from 'react-router-dom'

export async function request(path, method = 'GET', body, signal) {
  const res = await fetch('/api/v1/' + path, {
    method,
    signal,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await res.json().catch(() => ({}))
  if (!res.ok || !payload.success) {
    const detail = payload.errors?.[0]
    const message = detail
      ? [detail.field, detail.message].filter(Boolean).join(' – ')
      : payload.message
    throw Object.assign(new Error(message || 'Unable to reach the PlantPulse API'), {
      status: res.status,
    })
  }
  return payload
}

export function useResource(path, enabled = true) {
  return useQuery({
    queryKey: [path],
    enabled,
    queryFn: ({ signal }) => request(path, 'GET', null, signal),
  })
}

export function usePlant() {
  const context = useOutletContext()
  const role = context.plant.workspace.role
  const can = (...roles) => ['ADMIN', 'SUPERVISOR', ...roles].includes(role)
  return { ...context, can }
}

export const fmt = (value) =>
  value == null ? '—' : Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const time = (date) => (date ? new Date(date).toLocaleTimeString('en-GB') : '—')
export const dateTime = (date) =>
  date ? new Date(date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
export const words = (value) => String(value).replaceAll('_', ' ').toLowerCase()
export const fieldValues = (event) => Object.fromEntries(new FormData(event.currentTarget))
export function downloadCsv(filename, rows) {
  const quote = (cell) => {
    let val = String(cell ?? '')
    if (typeof cell === 'string' && /^[\s]*[=+@-]/.test(val)) val = "'" + val
    return '"' + val.replaceAll('"', '""') + '"'
  }
  const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = filename + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
