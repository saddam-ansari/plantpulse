import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Cog, BellRing, RadioTower, Gauge, Download, Star } from 'lucide-react'
import { usePlant, useResource, fmt, time, dateTime, downloadCsv, words } from '../api'
import { Heading, Loading, Status } from '../components/UI'
import ProcessDiagram from '../components/ProcessDiagram'

function Trend() {
  const { plant, run } = usePlant()
  const [hours, setHours] = useState(6)
  const [params, setParams] = useSearchParams()
  const account = useResource('account').data?.data
  const sensors = plant.instruments
  const current =
    sensors.find((s) => s.id === params.get('sensor')) ||
    sensors.find((s) => s.tag === (account?.favoriteTag || 'FT-101')) ||
    sensors[0]
  const history = useResource('instruments/' + current?.id + '/measurements?hours=' + hours, !!current)
  const rows = history.data?.data
  const points = useMemo(
    () =>
      rows?.map((row) => ({
        x: Date.parse(row.recordedAt),
        y: row.quality === 'GOOD' ? row.engineeringValue : null,
      })),
    [rows],
  )
  if (!current) return <p>No instruments configured</p>
  const latest = current.measurements[0]
  const saved = account?.favoriteTag === current.tag
  const exportData = () =>
    downloadCsv(current.tag, [
      ['Timestamp (UTC)', 'Value', 'Unit', 'Raw (mA)', 'Quality'],
      ...rows.map((r) => [r.recordedAt, r.engineeringValue, r.unit, r.rawValue, r.quality]),
    ])
  return (
    <section className="panel">
      <div className="row spread">
        <h2>Process trend</h2>
        <div className="row">
          <select
            aria-label="Trend instrument"
            value={current.id}
            onChange={(e) => setParams({ sensor: e.target.value })}
          >
            {sensors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.tag} · {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="History range"
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
          >
            {[1, 6, 24].map((n) => (
              <option key={n} value={n}>
                {n}h
              </option>
            ))}
          </select>
          {account && (
            <button
              title={saved ? 'Clear preferred trend' : 'Save preferred trend'}
              onClick={() =>
                run('account', 'PATCH', { favoriteTag: saved ? null : current.tag }).catch(() => {})
              }
            >
              <Star size={16} fill={saved ? 'currentColor' : 'none'} />
            </button>
          )}
          <button disabled={!rows?.length} title="Export trend CSV" onClick={exportData}>
            <Download size={16} />
          </button>
        </div>
      </div>
      <div className="row reading">
        <strong>
          {current.isActive && latest?.quality === 'GOOD' ? fmt(latest.engineeringValue) : '—'}{' '}
          {current.unit}
        </strong>
        <Status value={current.isActive ? latest?.quality || 'WAITING' : 'INACTIVE'} />
        <small>{time(latest?.recordedAt)}</small>
      </div>
      {!rows ? (
        <Loading query={history} />
      ) : !rows.length ? (
        <p>Waiting for a sample</p>
      ) : (
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={points} margin={{ top: 10, right: 16, bottom: 0, left: -18 }}>
              <defs>
                <linearGradient id="curve" x2="0" y2="1">
                  <stop stopColor="#2dd4bf" stopOpacity=".35" />
                  <stop offset="1" stopColor="#2dd4bf" stopOpacity="0" />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#26364a" strokeDasharray="4 5" vertical={false} />
              <XAxis
                dataKey="x"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={(n) => time(n).slice(0, 5)}
                minTickGap={28}
                tickLine={false}
              />
              <YAxis domain={['auto', 'auto']} tickFormatter={fmt} axisLine={false} tickLine={false} />
              <Tooltip
                labelFormatter={dateTime}
                contentStyle={{ background: '#142033', borderColor: '#32465b' }}
              />
              <Area
                name={current.tag}
                dataKey="y"
                unit={' ' + current.unit}
                isAnimationActive={false}
                stroke="#2dd4bf"
                strokeWidth={2}
                fill="url(#curve)"
                dot={points.length === 1}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <small>Latest sample per 5 minutes · Invalid readings appear as gaps</small>
    </section>
  )
}

function Alerts() {
  const query = useResource('alarms')
  const events = query.data?.data.events.filter((a) => a.state !== 'CLEARED')
  return (
    <section className="panel">
      <div className="row spread">
        <h2>Open alarms</h2>
        <Link to="alarms">View all →</Link>
      </div>
      {!events ? (
        <Loading query={query} />
      ) : !events.length ? (
        <p className="empty">No open alarms</p>
      ) : (
        events.slice(0, 4).map((event) => (
          <div className="event" key={event.id}>
            <Status value={event.state} />
            <strong>{event.message}</strong>
            <small>{dateTime(event.triggeredAt)}</small>
          </div>
        ))
      )}
    </section>
  )
}

export default function Dashboard() {
  const { plant } = usePlant()
  const { workspace, controllers, equipment, instruments, openAlarms } = plant
  const metrics = [
    [
      'Running equipment',
      equipment.filter((e) => e.status === 'RUNNING').length,
      equipment.length,
      Cog,
      'equipment',
    ],
    [
      'Good signals',
      instruments.filter((s) => s.isActive && s.measurements[0]?.quality === 'GOOD').length,
      instruments.length,
      Gauge,
      'instruments',
    ],
    [
      'Online controllers',
      controllers.filter((c) => c.status === 'ONLINE').length,
      controllers.length,
      RadioTower,
      'io-management',
    ],
    ['Open alarms', openAlarms, null, BellRing, 'alarms'],
  ]
  const value = (tag) => {
    const s = instruments.find((i) => i.tag === tag)
    const m = s?.measurements[0]
    return s?.isActive && m?.quality === 'GOOD' ? m.engineeringValue : null
  }
  const running = (tag) => equipment.some((e) => e.tag === tag && e.status === 'RUNNING')
  return (
    <>
      <Heading title="Plant overview" subtitle={'Last scan · ' + time(workspace.scannedAt)}>
        <Link to="simulation">Scenario · {words(workspace.scenario)} →</Link>
      </Heading>
      <div className="metrics">
        {metrics.map(([label, count, total, Icon, url]) => (
          <Link key={url} to={url} className="panel metric">
            <div>
              <p>{label}</p>
              <strong>{count}</strong>
              {total && <small> / {total}</small>}
            </div>
            <Icon size={22} className={url === 'alarms' && count ? 'warning' : 'accent'} />
          </Link>
        ))}
      </div>
      <section className="panel">
        <div className="row spread">
          <h2>Water treatment process</h2>
          <small>Raw water intake → Treated storage</small>
        </div>
        <div className="diagram">
          <ProcessDiagram
            inlet={value('LT-101')}
            storage={value('LT-103')}
            flow={value('FT-101')}
            pressure={value('PT-102')}
            running={running('P-101')}
            valve={running('XV-101')}
            dosing={running('DP-101')}
          />
        </div>
      </section>
      <div className="split">
        <Trend />
        <Alerts />
      </div>
    </>
  )
}
