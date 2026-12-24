import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { words } from '../api'

export function Status({ value }) {
  return <span className={'status ' + value}>{words(value)}</span>
}

export function Heading({ title, subtitle, children }) {
  return (
    <header className="row spread heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="row">{children}</div>
    </header>
  )
}

export function Modal({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row spread">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X size={17} />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Editor({ title, close, submit, children, action = 'Save changes' }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Modal title={title} close={close}>
      <form
        className="fields"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            await submit(e)
            close()
          } catch (err) {
            setError(err.message)
          } finally {
            setBusy(false)
          }
        }}
      >
        {children}
        {error && <p role="alert">{error}</p>}
        <div className="row end">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : action}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function Field({ label, options, children, ...props }) {
  return (
    <label>
      {label}
      {options || children ? (
        <select {...props}>
          {children}
          {options?.map((item) => (
            <option key={item} value={item}>
              {words(item)}
            </option>
          ))}
        </select>
      ) : (
        <input {...props} />
      )}
    </label>
  )
}

export function Pager({ page, pages, setPage }) {
  if (pages <= 1) return null
  return (
    <div className="row end pager">
      <button disabled={page <= 1} aria-label="Previous page" onClick={() => setPage(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button disabled={page >= pages} aria-label="Next page" onClick={() => setPage(page + 1)}>
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

// Small registers use client pages. The Equipment API handles its own search and pagination.
export function Table({ headers, rows, render, size = 12, empty = 'No matching records' }) {
  const [selected, setSelected] = useState(1)
  const pages = Math.ceil(rows.length / size)
  const page = Math.min(selected, pages || 1)
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice((page - 1) * size, page * size).map((item) => (
              <tr key={item.id}>
                {render(item).map((value, i) => (
                  <td key={headers[i]}>{value ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="empty">{empty}</p>}
      <Pager page={page} pages={pages} setPage={setSelected} />
    </>
  )
}
export function Loading({ query }) {
  return query.isError ? (
    <div className="row">
      <p role="alert">{query.error.message}</p>
      <button onClick={() => query.refetch()}>Retry</button>
    </div>
  ) : (
    <p className="empty" role="status">
      Loading…
    </p>
  )
}
