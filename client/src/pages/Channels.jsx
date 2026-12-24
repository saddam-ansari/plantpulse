import { useState } from 'react'
import { usePlant, fmt, fieldValues } from '../api'
import { Heading, Status, Table, Editor, Field } from '../components/UI'

export default function Channels() {
  const { plant, run, can, busy } = usePlant()
  const writable = can('INSTRUMENTATION')
  const [selected, select] = useState('')
  const [signal, setSignal] = useState('')
  const [config, setConfig] = useState(null)
  const [edit, setEdit] = useState(null)
  const controller = plant.controllers.find((c) => c.id === selected) || plant.controllers[0]
  const rows = plant.channels.filter(
    (c) => c.controllerId === controller?.id && (!signal || c.signalType === signal),
  )
  const change = (ch, fields) => run('io-channels/' + ch.id, 'PATCH', fields)
  return (
    <>
      <Heading
        title="I/O management"
        subtitle="Virtual controllers · AI and DI are inputs. AO and DO send simulated commands."
      >
        {writable && (
          <>
            <button onClick={() => setConfig({ type: 'Controller' })}>Add controller</button>
            <button onClick={() => setConfig({ type: 'Channel' })}>Map channel</button>
          </>
        )}
      </Heading>
      <div className="row">
        {plant.controllers.map((c) => (
          <button key={c.id} aria-pressed={controller.id === c.id} onClick={() => select(c.id)}>
            {plant.controllers.filter((other) => other.tag === c.tag).length > 1 &&
              plant.areas.find((a) => a.id === c.areaId)?.name + ' · '}
            {c.tag}
            <Status value={c.status} />
          </button>
        ))}
      </div>
      {controller && (
        <section className="panel">
          <div className="row spread">
            <div>
              <h2>{controller.name}</h2>
              <p>{plant.areas.find((a) => a.id === controller.areaId)?.name}</p>
            </div>
            <div className="row">
              {writable && (
                <select
                  aria-label="Controller status"
                  disabled={busy}
                  value={controller.status}
                  onChange={(e) =>
                    run('controllers/' + controller.id, 'PATCH', { status: e.target.value }).catch(
                      () => {},
                    )
                  }
                >
                  {['ONLINE', 'OFFLINE', 'FAULT'].map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              )}
              <select value={signal} aria-label="Signal" onChange={(e) => setSignal(e.target.value)}>
                <option value="">All signals</option>
                {['AI', 'AO', 'DI', 'DO'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          <Table
            key={controller.id + signal}
            rows={rows}
            headers={['Channel', 'Signal', 'Assignment', 'Raw', 'Process value', 'State', 'Controls']}
            render={(ch) => {
              const asset = plant.equipment.find((e) => e.id === ch.equipmentId)
              const sensor = plant.instruments.find((i) => i.id === ch.instrumentId)
              const sample = sensor?.measurements[0]
              const available = ch.isEnabled && controller.status === 'ONLINE'
              const analog = ch.signalType.startsWith('A')
              const output = ch.signalType.endsWith('O')
              const bit = Number(asset?.status === 'RUNNING')
              const quality = !ch.isEnabled
                ? 'DISABLED'
                : !available
                  ? 'OFFLINE'
                  : sensor
                    ? sensor.isActive
                      ? sample?.quality || 'WAITING'
                      : 'INACTIVE'
                    : 'GOOD'
              const value = sensor
                ? sample?.engineeringValue
                : output
                  ? (ch.outputValue ?? (analog ? 100 : bit))
                  : bit
              const raw = sensor ? sample?.rawValue : analog ? 4 + value * 0.16 : value
              return [
                ch.tag,
                ch.signalType,
                ch.name,
                quality === 'GOOD' ? fmt(raw) + (analog ? ' mA' : '') : null,
                quality === 'GOOD' ? fmt(value) + ' ' + (sensor?.unit ?? (analog ? '%' : '')) : null,
                <Status value={quality} />,
                writable || can('OPERATOR') ? (
                  <div className="row">
                    {writable && (
                      <button onClick={() => setConfig({ type: 'Mapping', ch })}>Mapping</button>
                    )}
                    {writable && (
                      <button
                        disabled={busy}
                        onClick={() => change(ch, { isEnabled: !ch.isEnabled }).catch(() => {})}
                      >
                        {ch.isEnabled ? 'Disable' : 'Enable'}
                      </button>
                    )}
                    {can('OPERATOR') && output && (
                      <button disabled={!available || busy} onClick={() => setEdit({ ...ch, value })}>
                        Command
                      </button>
                    )}
                  </div>
                ) : output ? (
                  'Output'
                ) : (
                  'Input'
                ),
              ]
            }}
          />
        </section>
      )}
      {config?.type === 'Controller' && (
        <Editor
          title="Add controller"
          close={() => setConfig(null)}
          submit={async (e) => {
            const result = await run('controllers', 'POST', fieldValues(e))
            select(result.id)
          }}
        >
          <Field label="Area" name="areaId" defaultValue={controller.areaId}>
            {plant.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.plant.name} · {a.name}
              </option>
            ))}
          </Field>
          <Field label="Tag" name="tag" required maxLength={50} />
          <Field label="Name" name="name" required maxLength={100} />
        </Editor>
      )}
      {config?.type === 'Channel' && (
        <Editor
          title={'Map channel · ' + controller.tag}
          close={() => setConfig(null)}
          submit={(e) => run('io-channels', 'POST', { ...fieldValues(e), controllerId: controller.id })}
        >
          <p>
            New analog inputs are created from Instruments. Choose an asset from this controller’s area
            for other signals.
          </p>
          <Field label="Equipment" name="equipmentId" required>
            <option value="">Choose equipment</option>
            {plant.equipment
              .filter((a) => a.areaId === controller.areaId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.tag} · {a.name}
                </option>
              ))}
          </Field>
          <Field label="Signal type" name="signalType">
            <option value="DI">DI · Running feedback</option>
            <option value="DO">DO · Start or stop</option>
            <option value="AO">AO · Reference (%)</option>
          </Field>
        </Editor>
      )}
      {config?.type === 'Mapping' && (
        <Editor
          title={config.ch.name}
          close={() => setConfig(null)}
          submit={async (e) => {
            const { controllerId } = fieldValues(e)
            const path = 'io-channels/' + config.ch.id
            if (controllerId === 'remove') await run(path, 'DELETE')
            else {
              await run(path + '/assign', 'POST', { controllerId })
              select(controllerId)
            }
          }}
        >
          <p>
            {controller.tag} · {config.ch.tag} · {config.ch.address || 'Virtual address'} ·{' '}
            {config.ch.rawMin}–{config.ch.rawMax} raw → {config.ch.engineeringMin}–
            {config.ch.engineeringMax} {config.ch.unit}
          </p>
          <Field label="Move to another controller in this area" name="controllerId" required>
            <option value="">Choose a destination</option>
            {plant.controllers
              .filter((c) => c.areaId === controller.areaId && c.id !== controller.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tag}
                </option>
              ))}
            {!config.ch.instrumentId && <option value="remove">Remove mapping</option>}
          </Field>
          <p>Add a controller to this area first if no destination is listed.</p>
        </Editor>
      )}
      {edit && (
        <Editor
          title={edit.name}
          close={() => setEdit(null)}
          action="Send command"
          submit={(e) => change(edit, { outputValue: Number(fieldValues(e).outputValue) })}
        >
          {edit.signalType === 'DO' ? (
            <Field label="Command" name="outputValue" defaultValue={edit.value}>
              <option value="0">0 · Stop</option>
              <option value="1">1 · Start</option>
            </Field>
          ) : (
            <Field
              label="Reference (%)"
              name="outputValue"
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              defaultValue={edit.value}
            />
          )}
        </Editor>
      )}
    </>
  )
}
