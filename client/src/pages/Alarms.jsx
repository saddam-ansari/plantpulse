import { useState } from 'react'
import { usePlant, useResource, fieldValues, dateTime, fmt, words, downloadCsv } from '../api'
import { Heading, Table, Status, Loading, Editor, Field } from '../components/UI'

export default function Alarms() {
  const { plant, run, can, busy } = usePlant()
  const writable = can('OPERATOR')
  const [add, setAdd] = useState(false)
  const [edit, setEdit] = useState(null)
  const [filter, setFilter] = useState('')
  const query = useResource('alarms')
  if (!query.data) return <Loading query={query} />
  const { rules, events } = query.data.data
  const rows = events.filter((e) => !filter || e.state === filter)
  const ruleOf = (e) => rules.find((r) => r.id === e.alarmRuleId)
  const sensor = (rule) => plant.instruments.find((i) => i.id === rule.instrumentId)
  const exportData = () =>
    downloadCsv('alarms', [
      ['Message', 'Severity', 'State', 'Triggered (UTC)', 'Acknowledged (UTC)', 'Cleared (UTC)'],
      ...rows.map((e) => [
        e.message,
        ruleOf(e)?.severity,
        e.state,
        e.triggeredAt,
        e.acknowledgedAt,
        e.clearedAt,
      ]),
    ])
  return (
    <>
      <Heading
        title="Alarms"
        subtitle="Acknowledging an alarm records that you saw it. The process must recover for it to clear."
      >
        <button onClick={exportData}>Export events</button>
      </Heading>
      <section className="panel">
        <div className="row spread">
          <h2>Events</h2>
          <select aria-label="State" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All states</option>
            {['ACTIVE', 'ACKNOWLEDGED', 'CLEARED'].map((s) => (
              <option key={s} value={s}>
                {words(s)}
              </option>
            ))}
          </select>
        </div>
        <Table
          key={filter}
          rows={rows}
          size={8}
          headers={[
            'Event',
            'Severity',
            'Value',
            'Triggered',
            'State',
            'Acknowledged',
            'Cleared',
            'Action',
          ]}
          render={(e) => [
            e.message,
            <Status value={ruleOf(e)?.severity} />,
            fmt(e.triggerValue),
            dateTime(e.triggeredAt),
            <Status value={e.state} />,
            dateTime(e.acknowledgedAt),
            dateTime(e.clearedAt),
            writable && e.state === 'ACTIVE' ? (
              <button
                disabled={busy}
                onClick={() => run('alarms/' + e.id + '/acknowledge', 'PATCH').catch(() => {})}
              >
                Acknowledge
              </button>
            ) : null,
          ]}
        />
        <small>Includes up to 100 recently cleared events</small>
      </section>
      <section className="panel">
        <div className="row spread">
          <h2>Alarm rules</h2>
          {can('INSTRUMENTATION') && <button onClick={() => setAdd(true)}>New rule</button>}
        </div>
        <Table
          rows={rules}
          headers={[
            'Rule',
            'Source',
            'Condition',
            'Threshold',
            'Deadband',
            'Delay',
            'Severity',
            'Action',
          ]}
          render={(r) => [
            r.name,
            sensor(r)?.tag ?? plant.equipment.find((e) => e.id === r.equipmentId)?.tag,
            words(r.condition),
            fmt(r.threshold) + ' ' + (sensor(r)?.unit || ''),
            r.deadband,
            r.delaySeconds + ' s',
            <Status value={r.severity} />,
            can('INSTRUMENTATION') && r.threshold != null ? (
              <button onClick={() => setEdit(r)}>Configure</button>
            ) : null,
          ]}
        />
      </section>
      {add && (
        <Editor
          title="New rule"
          close={() => setAdd(false)}
          submit={(e) => {
            const data = fieldValues(e)
            data.threshold = data.threshold === '' ? null : Number(data.threshold)
            return run('alarm-rules', 'POST', data)
          }}
        >
          <Field label="Rule name" name="name" required maxLength={100} />
          <Field label="Instrument" name="instrumentId" required>
            {plant.instruments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.tag} · {s.minRange}–{s.maxRange} {s.unit}
              </option>
            ))}
          </Field>
          <Field
            label="Condition"
            name="condition"
            options={['HIGH', 'HIGH_HIGH', 'LOW', 'LOW_LOW', 'BAD_QUALITY']}
          />
          <Field
            label="Severity"
            name="severity"
            options={['LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'INFO']}
          />
          <Field label="Threshold (skip for bad quality)" name="threshold" type="number" step="any" />
        </Editor>
      )}
      {edit && (
        <Editor
          title={edit.name}
          close={() => setEdit(null)}
          submit={(e) => {
            const fields = fieldValues(e)
            return run('alarm-rules/' + edit.id, 'PATCH', {
              threshold: Number(fields.threshold),
              deadband: Number(fields.deadband),
              delaySeconds: Number(fields.delaySeconds),
            })
          }}
        >
          <p>
            Range {sensor(edit)?.minRange} – {sensor(edit)?.maxRange} {sensor(edit)?.unit}. Deadband
            sets how far the reading must recover to clear the event.
          </p>
          <Field
            label="Threshold"
            name="threshold"
            required
            type="number"
            step="any"
            defaultValue={edit.threshold}
          />
          <Field
            label="Deadband"
            name="deadband"
            min="0"
            required
            type="number"
            step="any"
            defaultValue={edit.deadband}
          />
          <Field
            label="Delay (seconds)"
            name="delaySeconds"
            min="0"
            max="600"
            required
            type="number"
            defaultValue={edit.delaySeconds}
          />
        </Editor>
      )}
    </>
  )
}
