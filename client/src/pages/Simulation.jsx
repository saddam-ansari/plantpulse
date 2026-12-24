import { Link } from 'react-router-dom'
import { usePlant, time, fmt } from '../api'
import { Heading, Status, Table } from '../components/UI'

const scenarios = [
  ['NORMAL', 'Normal operation', 'Remove overrides. Restart P-101 manually after a low intake trip.'],
  [
    'LOW_INTAKE',
    'Low intake',
    'Force LT-101 to about 14%. P-101 stops and cannot restart until intake recovers.',
  ],
  [
    'FILTER_BLOCKAGE',
    'Filter blockage',
    'Raise PT-102 to 10 bar. Observe high and high-high alarms after their configured delays.',
  ],
  ['HIGH_LEVEL', 'High storage level', 'Override LT-103 at 96% and inspect the high storage alarm.'],
  ['PUMP_STOPPED', 'Pump trip', 'Stop P-101, inhibit its restart and check the flow feedback.'],
  [
    'FLOW_MISMATCH',
    'Flow mismatch',
    'Reduce distribution flow to 15% and watch the storage level rise.',
  ],
  ['STALE_SIGNAL', 'Stale temperature', 'Mark TT-101 as uncertain and withhold its value.'],
  [
    'SENSOR_FAILURE',
    'Sensor failure',
    'Mark the AIT-102 turbidity reading as bad. Its trend shows a gap until recovery.',
  ],
]

export default function Simulation() {
  const { plant, can, run, busy } = usePlant()
  const writable = can('OPERATOR')
  const { workspace } = plant
  const change = (body) => run('simulation', 'PATCH', body).catch(() => {})
  const disabled = !writable || busy
  return (
    <>
      <Heading
        title="Simulation"
        subtitle={
          writable
            ? 'Changes affect only this sandbox. Each scenario takes one immediate sample.'
            : 'Start a sandbox to run the exercises.'
        }
      >
        <button disabled={disabled} onClick={() => change({ running: !workspace.running })}>
          {workspace.running ? 'Pause' : 'Resume'}
        </button>
        <button disabled={disabled} onClick={() => run('simulation/step', 'POST').catch(() => {})}>
          Single scan
        </button>
      </Heading>
      <section className="panel">
        <div className="row spread">
          <h2>Operating conditions</h2>
          <small>
            {workspace.running ? '5 second cycle' : 'Paused'} · Last scan {time(workspace.scannedAt)}
          </small>
        </div>
        {scenarios.map(([key, title, description]) => (
          <div key={key} className="scenario row spread">
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <button
              aria-pressed={workspace.scenario === key}
              disabled={disabled || workspace.scenario === key}
              onClick={() => change({ scenario: key })}
            >
              {workspace.scenario === key ? 'Selected' : 'Run ' + title.toLowerCase()}
            </button>
          </div>
        ))}
      </section>
      <section className="panel">
        <div className="row spread">
          <h2>Watch list</h2>
          <div className="row">
            <Link to="../io-management">I/O commands →</Link>
            <Link to="../alarms">Alarms →</Link>
          </div>
        </div>
        <Table
          headers={['Tag', 'Name', 'Reading', 'Quality']}
          rows={plant.instruments.filter((s) =>
            ['PT-102', 'LT-101', 'FT-101', 'AIT-102', 'LT-103', 'TT-101', 'FT-103'].includes(s.tag),
          )}
          render={(s) => {
            const m = s.measurements[0]
            return [
              s.tag,
              s.name,
              s.isActive && m?.quality === 'GOOD' ? fmt(m.engineeringValue) + ' ' + s.unit : null,
              <Status value={s.isActive ? m?.quality || 'WAITING' : 'INACTIVE'} />,
            ]
          }}
        />
      </section>
    </>
  )
}
