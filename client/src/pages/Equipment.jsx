import { useState } from 'react'
import { usePlant, useResource, fieldValues, words } from '../api'
import { Editor, Field, Heading, Loading, Modal, Pager, Status, Table } from '../components/UI'

const types = ['PUMP', 'MOTOR', 'VALVE', 'TANK', 'OTHER']
const statuses = ['STOPPED', 'RUNNING', 'FAULT', 'MAINTENANCE']

function Details({ id, close }) {
  const query = useResource('equipment/' + id)
  const item = query.data?.data
  return (
    <Modal title={item?.tag || 'Equipment'} close={close}>
      {!item ? (
        <Loading query={query} />
      ) : (
        <div className="fields">
          <h3>
            {item.name} · {item.area.name}
          </h3>
          <p>{item.description}</p>
          <Status value={item.status} />
          {['instruments', 'ioChannels', 'alarmRules', 'maintenanceOrders'].map((key, i) => (
            <div key={key}>
              <h3>
                {['Instruments', 'I/O channels', 'Alarm rules', 'Work orders'][i]} ({item[key].length})
              </h3>
              {item[key].map((link) => (
                <p key={link.id}>
                  {link.tag} {link.name || link.title} {link.status && words(link.status)}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}

export default function Equipment() {
  const { plant, can, run } = usePlant()
  const writable = can()
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState(null)
  const [detail, setDetail] = useState(null)
  const [remove, setRemove] = useState(null)
  const params = new URLSearchParams({ page, limit: 10, sortBy: 'tag', ...filters })
  const query = useResource('equipment?' + params)
  const list = query.data
  function search(e) {
    e.preventDefault()
    setPage(1)
    setFilters(Object.fromEntries([...new FormData(e.currentTarget)].filter(([, value]) => value)))
  }
  return (
    <>
      <Heading
        title="Equipment"
        subtitle="Select a tag to see wiring, associated instruments and work orders."
      >
        {writable && (
          <button className="primary" onClick={() => setEditor({})}>
            Add equipment
          </button>
        )}
      </Heading>
      <section className="panel">
        <form className="row filters" onSubmit={search}>
          <input
            name="search"
            type="search"
            aria-label="Search equipment"
            placeholder="Search tag or name"
            maxLength={100}
          />
          <select name="areaId" aria-label="Filter area">
            <option value="">All areas</option>
            {plant.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.plant.name} · {a.name}
              </option>
            ))}
          </select>
          <select name="type" aria-label="Filter type">
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {words(t)}
              </option>
            ))}
          </select>
          <select name="status" aria-label="Filter status">
            <option value="">All states</option>
            {statuses.map((t) => (
              <option key={t} value={t}>
                {words(t)}
              </option>
            ))}
          </select>
          <select aria-label="Sort equipment" name="sortBy" defaultValue="tag">
            {['tag', 'name', 'type', 'status'].map((key) => (
              <option key={key} value={key}>
                Sort by {key}
              </option>
            ))}
          </select>
          <select aria-label="Order" name="sortOrder">
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
          <button>Apply</button>
          <button
            type="reset"
            onClick={() => {
              setPage(1)
              setFilters({})
            }}
          >
            Clear
          </button>
        </form>
        {list ? (
          <>
            <small>{list.pagination.totalRecords} records</small>
            <Table
              headers={['Tag', 'Equipment', 'Area', 'Type', 'Status', 'Actions']}
              rows={list.data}
              render={(item) => [
                <button className="link" onClick={() => setDetail(item.id)}>
                  {item.tag}
                </button>,
                item.name,
                item.area.name,
                words(item.type),
                <Status value={item.status} />,
                writable ? (
                  <div className="row">
                    <button onClick={() => setEditor(item)}>Edit</button>
                    <button className="danger" onClick={() => setRemove(item)}>
                      Delete
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setDetail(item.id)}>Details</button>
                ),
              ]}
            />
            <Pager page={page} pages={list.pagination.totalPages} setPage={setPage} />
          </>
        ) : (
          <Loading query={query} />
        )}
      </section>
      {detail && <Details id={detail} close={() => setDetail(null)} />}
      {editor && (
        <Editor
          title={editor.id ? 'Edit equipment' : 'Add equipment'}
          close={() => setEditor(null)}
          submit={(e) =>
            editor.id
              ? run('equipment/' + editor.id, 'PATCH', fieldValues(e))
              : run('equipment', 'POST', fieldValues(e))
          }
        >
          <Field label="Tag" required name="tag" defaultValue={editor.tag} maxLength={50} />
          <Field label="Name" required name="name" defaultValue={editor.name} maxLength={100} />
          <Field label="Area" name="areaId" defaultValue={editor.areaId}>
            {plant.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.plant.name} · {a.name}
              </option>
            ))}
          </Field>
          <Field label="Type" name="type" options={types} defaultValue={editor.type} />
          <Field
            label="Operating status"
            name="status"
            options={statuses}
            defaultValue={editor.status}
          />
          <Field
            label="Description"
            name="description"
            maxLength={500}
            defaultValue={editor.description}
          />
        </Editor>
      )}
      {remove && (
        <Editor
          title={'Delete ' + remove.tag + '?'}
          action="Delete equipment"
          close={() => setRemove(null)}
          submit={async () => {
            await run('equipment/' + remove.id, 'DELETE')
            if (list.data.length === 1 && page > 1) setPage(page - 1)
          }}
        >
          <p>Only equipment without linked records can be removed.</p>
        </Editor>
      )}
    </>
  )
}
