import { useResource, dateTime, words, downloadCsv } from '../api'
import { Heading, Table, Status, Loading } from '../components/UI'

export default function Reports() {
  const query = useResource('reports')
  if (!query.data) return <Loading query={query} />
  const { activity, orders, equipment, alarms } = query.data.data
  const sections = [
    ['Equipment', equipment],
    ['Alarm events', alarms],
    ['Work orders', orders],
  ]
  return (
    <>
      <Heading
        title="Reports"
        subtitle="Counts include all records in this workspace. CSV timestamps use UTC."
      >
        <button
          onClick={() =>
            downloadCsv('summary', [
              ['Module', 'State', 'Count'],
              ...sections.flatMap(([title, rows]) =>
                rows.map((row) => [title, row.status || row.state, row._count]),
              ),
            ])
          }
        >
          Export summary
        </button>
      </Heading>
      <div className="summary">
        {sections.map(([title, rows]) => (
          <section key={title} className="panel">
            <h2>{title}</h2>
            {rows.map((row) => (
              <div key={row.status || row.state} className="row spread event">
                <Status value={row.status || row.state} />
                <strong>{row._count}</strong>
              </div>
            ))}
            {!rows.length && <p className="empty">No records</p>}
          </section>
        ))}
      </div>
      <section className="panel">
        <div className="row spread">
          <h2>Latest 100 audit entries</h2>
          <button
            onClick={() =>
              downloadCsv('activity', [
                ['Timestamp (UTC)', 'Actor', 'Action', 'Entity'],
                ...activity.map((e) => [e.createdAt, e.actorType, e.action, e.entityType]),
              ])
            }
          >
            Export activity
          </button>
        </div>
        <Table
          rows={activity}
          headers={['Time', 'Actor', 'Action', 'Entity']}
          render={(e) => [dateTime(e.createdAt), words(e.actorType), words(e.action), e.entityType]}
        />
      </section>
    </>
  )
}
