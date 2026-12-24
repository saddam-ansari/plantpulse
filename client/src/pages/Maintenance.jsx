import { useState } from 'react'
import { usePlant, useResource, dateTime, fieldValues, fmt, words } from '../api'
import { Heading, Loading, Status, Table, Editor, Field } from '../components/UI'

function form(e) {
  const fields = fieldValues(e)
  for (const key of ['scheduledAt', 'nextDueAt']) {
    if (fields[key]) fields[key] = new Date(fields[key]).toISOString()
    else delete fields[key]
  }
  if (!fields.assignedTo) delete fields.assignedTo
  return fields
}

export default function Maintenance() {
  const { plant, run, can } = usePlant()
  const writable = can('MAINTENANCE')
  const [edit, setEdit] = useState(null)
  const query = useResource('maintenance')
  if (!query.data) return <Loading query={query} />
  const { orders, calibrations } = query.data.data
  const close = () => setEdit(null)
  return (
    <>
      <Heading
        title="Maintenance"
        subtitle="Schedule equipment work and track transmitter calibrations."
      >
        {can('MAINTENANCE', 'INSTRUMENTATION') && (
          <button onClick={() => setEdit('calibration')}>Record calibration</button>
        )}
        {writable && (
          <button className="primary" onClick={() => setEdit('order')}>
            New work order
          </button>
        )}
      </Heading>
      <section className="panel">
        <h2>Work orders</h2>
        <Table
          rows={orders}
          size={8}
          headers={[
            'Equipment',
            'Work order',
            'Type',
            'Priority',
            'Assigned to',
            'Scheduled',
            'Status',
            'Action',
          ]}
          render={(o) => [
            plant.equipment.find((e) => e.id === o.equipmentId)?.tag,
            <span title={o.workOrderNo}>{o.title}</span>,
            words(o.type),
            <Status value={o.priority} />,
            o.assignedTo,
            dateTime(o.scheduledAt),
            <Status value={o.status} />,
            writable && !['COMPLETED', 'CANCELLED'].includes(o.status) ? (
              <button onClick={() => setEdit(o)}>Update</button>
            ) : null,
          ]}
        />
      </section>
      <section className="panel">
        <h2>Calibration history</h2>
        <Table
          rows={calibrations}
          size={8}
          headers={['Tag', 'Calibrated', 'Performed by', 'As found', 'As left', 'Result', 'Next due']}
          render={(c) => [
            plant.instruments.find((i) => i.id === c.instrumentId)?.tag,
            dateTime(c.calibratedAt),
            c.performedBy,
            fmt(c.asFoundValue),
            fmt(c.asLeftValue),
            <Status value={c.result} />,
            dateTime(c.nextDueAt),
          ]}
        />
      </section>
      {edit === 'order' && (
        <Editor
          title="New work order"
          close={close}
          action="Create order"
          submit={(e) => run('maintenance', 'POST', form(e))}
        >
          <Field label="Equipment" name="equipmentId" required>
            {plant.equipment.map((e) => (
              <option key={e.id} value={e.id}>
                {e.tag} · {e.name}
              </option>
            ))}
          </Field>
          <Field label="Title" name="title" required maxLength={100} />
          <Field
            label="Type"
            name="type"
            options={['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'EMERGENCY']}
          />
          <Field
            label="Priority"
            name="priority"
            defaultValue="MEDIUM"
            options={['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']}
          />
          <Field label="Assigned to" name="assignedTo" maxLength={100} />
          <Field label="Scheduled for" name="scheduledAt" type="datetime-local" />
        </Editor>
      )}
      {edit?.id && (
        <Editor
          title={edit.title}
          close={close}
          submit={(e) => run('maintenance/' + edit.id, 'PATCH', form(e))}
        >
          <Field
            label="Status"
            name="status"
            options={['IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED']}
            defaultValue={edit.status}
          />
        </Editor>
      )}
      {edit === 'calibration' && (
        <Editor
          title="Record calibration"
          close={close}
          submit={(e) => {
            const data = form(e)
            return run('calibrations', 'POST', {
              ...data,
              asFoundValue: Number(data.asFoundValue),
              asLeftValue: Number(data.asLeftValue),
            })
          }}
        >
          <Field label="Instrument" name="instrumentId" required>
            {plant.instruments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.tag} · {s.name} ({s.unit})
              </option>
            ))}
          </Field>
          <Field label="Performed by" name="performedBy" required maxLength={100} />
          <Field label="As found" name="asFoundValue" type="number" step="any" required />
          <Field label="As left" name="asLeftValue" type="number" step="any" required />
          <Field label="Result" name="result" options={['PASSED', 'FAILED', 'CONDITIONAL']} />
          <Field label="Next due" name="nextDueAt" type="datetime-local" />
        </Editor>
      )}
    </>
  )
}
