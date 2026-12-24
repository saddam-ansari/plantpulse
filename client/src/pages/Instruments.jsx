import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePlant, fieldValues, fmt, time } from '../api'
import { Editor, Field, Heading, Status, Table } from '../components/UI'

const types = [
  'PRESSURE',
  'TEMPERATURE',
  'LEVEL',
  'FLOW',
  'PH',
  'TURBIDITY',
  'CONDUCTIVITY',
  'CHLORINE',
  'OTHER',
]

function SensorForm({ item, close }) {
  const { plant, run } = usePlant()
  const [area, setArea] = useState(item.areaId || plant.areas[0].id)
  function save(e) {
    const fields = fieldValues(e)
    fields.areaId = area
    fields.equipmentId ||= null
    fields.minRange = Number(fields.minRange)
    fields.maxRange = Number(fields.maxRange)
    fields.isActive = fields.isActive === 'on'
    return item.id ? run('instruments/' + item.id, 'PATCH', fields) : run('instruments', 'POST', fields)
  }
  return (
    <Editor title={item.id ? 'Edit instrument' : 'Add instrument'} close={close} submit={save}>
      <p>Each transmitter has one simulated 4–20 mA input on its area controller.</p>
      <Field label="Tag" name="tag" required defaultValue={item.tag} maxLength={50} />
      <Field label="Name" name="name" required defaultValue={item.name} maxLength={100} />
      <Field label="Area" disabled={!!item.id} value={area} onChange={(e) => setArea(e.target.value)}>
        {plant.areas.map((a) => (
          <option key={a.id} value={a.id}>
            {a.plant.name} · {a.name}
          </option>
        ))}
      </Field>
      <Field key={area} label="Equipment" name="equipmentId" defaultValue={item.equipmentId || ''}>
        <option value="">Area sensor</option>
        {plant.equipment
          .filter((e) => e.areaId === area)
          .map((e) => (
            <option key={e.id} value={e.id}>
              {e.tag} · {e.name}
            </option>
          ))}
      </Field>
      <Field label="Type" name="type" options={types} defaultValue={item.type} />
      <Field label="Unit" name="unit" required defaultValue={item.unit} maxLength={16} />
      <div className="pair">
        <Field
          label="Minimum"
          name="minRange"
          type="number"
          step="any"
          required
          defaultValue={item.minRange ?? 0}
        />
        <Field
          label="Maximum"
          name="maxRange"
          type="number"
          step="any"
          required
          defaultValue={item.maxRange ?? 100}
        />
      </div>
      <label>
        <input type="checkbox" name="isActive" defaultChecked={item.isActive ?? true} /> Sampling
        enabled
      </label>
    </Editor>
  )
}

export default function Instruments() {
  const { plant, can, run } = usePlant()
  const writable = can('INSTRUMENTATION')
  const [editor, setEditor] = useState(null)
  const [remove, setRemove] = useState(null)
  const [area, setArea] = useState('')
  const rows = plant.instruments.filter((i) => !area || i.areaId === area)
  return (
    <>
      <Heading
        title="Instruments"
        subtitle="Open a transmitter tag to inspect its trend and download samples."
      >
        {writable && (
          <button className="primary" onClick={() => setEditor({})}>
            Add instrument
          </button>
        )}
      </Heading>
      <section className="panel">
        <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">All areas</option>
          {plant.areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.plant.name} · {a.name}
            </option>
          ))}
        </select>
        <Table
          key={area}
          headers={[
            'Tag',
            'Transmitter',
            'Range',
            'Raw',
            'Value',
            'Quality',
            'Sample time',
            'Controls',
          ]}
          rows={rows}
          render={(s) => {
            const m = s.measurements[0]
            const valid = s.isActive && m?.quality === 'GOOD'
            return [
              <Link to={'/demo?sensor=' + s.id}>{s.tag}</Link>,
              s.name,
              s.minRange + ' – ' + s.maxRange + ' ' + s.unit,
              valid ? fmt(m.rawValue) + ' mA' : null,
              valid ? fmt(m.engineeringValue) + ' ' + s.unit : null,
              <Status value={s.isActive ? m?.quality || 'WAITING' : 'INACTIVE'} />,
              time(m?.recordedAt),
              writable ? (
                <div className="row">
                  <button onClick={() => setEditor(s)}>Edit</button>
                  <button className="danger" onClick={() => setRemove(s)}>
                    Delete
                  </button>
                </div>
              ) : (
                <Link to={'/demo?sensor=' + s.id}>Trend</Link>
              ),
            ]
          }}
        />
      </section>
      {editor && <SensorForm item={editor} close={() => setEditor(null)} />}
      {remove && (
        <Editor
          title={'Delete ' + remove.tag + '?'}
          close={() => setRemove(null)}
          action="Delete instrument"
          submit={() => run('instruments/' + remove.id, 'DELETE')}
        >
          <p>
            This deletes its input channel and measurements. Rules or calibration records prevent
            deletion.
          </p>
        </Editor>
      )}
    </>
  )
}
