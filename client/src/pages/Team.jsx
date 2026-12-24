import { useState } from 'react'
import { usePlant, useResource, fieldValues, dateTime, words } from '../api'
import { Heading, Field, Table, Loading, Editor, Modal } from '../components/UI'

const roles = {
  OPERATOR: 'Run exercises, send output commands and acknowledge alarms.',
  INSTRUMENTATION: 'Set up controllers, channels, sensors, calibration and alarm rules.',
  MAINTENANCE: 'Create or update work orders and record calibrations.',
  SUPERVISOR: 'Manage plant setup and all operating tasks.',
  VISITOR: 'Explore this sandbox in read-only mode.',
}

export default function Team() {
  const { plant, run, busy } = usePlant()
  const { type, role } = plant.workspace
  const owner = role === 'ADMIN'
  const passes = useResource('team', owner)
  const [mode, setMode] = useState('')
  const [code, setCode] = useState('')
  return (
    <>
      <Heading
        title="Team access"
        subtitle={
          owner ? 'You administer this sandbox. Passes expire with it.' : 'Your role · ' + words(role)
        }
      >
        {owner && (
          <button className="primary" onClick={() => setMode('Create pass')}>
            Create pass
          </button>
        )}
        {type === 'SHARED_DEMO' && (
          <button className="primary" onClick={() => setMode('Join sandbox')}>
            Join sandbox
          </button>
        )}
      </Heading>
      <section className="panel">
        <h2>Temporary roles</h2>
        <p>
          Each private code works once. Send it only to the intended participant. Use another browser
          profile to practise a role yourself.
        </p>
        {Object.entries(roles).map(([key, description]) => (
          <div key={key} className="scenario">
            <h3>{words(key).toUpperCase()}</h3>
            <p>{description}</p>
          </div>
        ))}
      </section>
      {owner && (
        <section className="panel">
          <h2>Access passes</h2>
          {!passes.data ? (
            <Loading query={passes} />
          ) : (
            <Table
              rows={passes.data.data}
              headers={['Role', 'Created', 'Redeemed', 'Action']}
              render={(p) => [
                words(p.role),
                dateTime(p.createdAt),
                dateTime(p.redeemedAt),
                <button disabled={busy} onClick={() => run('team/' + p.id, 'DELETE').catch(() => {})}>
                  Revoke
                </button>,
              ]}
            />
          )}
        </section>
      )}
      {mode && (
        <Editor
          title={mode}
          action={mode}
          close={() => setMode('')}
          submit={async (e) => {
            const fields = fieldValues(e)
            if (!owner) return run('team/join', 'POST', fields, true)
            const created = await run('team', 'POST', fields)
            setCode(created.code)
          }}
        >
          {owner ? (
            <Field label="Role" name="role" options={Object.keys(roles)} />
          ) : (
            <Field label="Private code" name="code" autoComplete="off" required />
          )}
        </Editor>
      )}
      {code && (
        <Modal title="One-time pass" close={() => setCode('')}>
          <div className="fields">
            <p>Copy this code now. The participant can enter it under Team access → Join sandbox.</p>
            <input
              readOnly
              aria-label="One-time code"
              value={code}
              onFocus={(e) => e.target.select()}
            />
            <button onClick={() => setCode('')}>Done</button>
          </div>
        </Modal>
      )}
    </>
  )
}
