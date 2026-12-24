import { useState } from 'react'
import { Menu, UserRound, FlaskConical, RotateCcw, LogOut, Waves } from 'lucide-react'
import { dateTime, fieldValues, useResource } from '../../api'
import { Editor, Field } from '../UI'

export default function Topbar({ plant, online, writable, stale, run, showMenu, busy }) {
  const [mode, setMode] = useState('')
  const account = useResource('account').data?.data
  const owner = plant.workspace.role === 'ADMIN'
  const register = mode === 'Register'
  const start = () => run('workspaces/sandbox', 'POST', null, true)
  const end = (reset) =>
    run('workspaces/sandbox' + (reset ? '/reset' : ''), reset ? 'POST' : 'DELETE', null, true)
  return (
    <>
      <div className="topbar row spread">
        <div className="row">
          <button className="menu" aria-label="Open navigation" onClick={showMenu}>
            <Menu size={18} />
          </button>
          <Waves className="accent" size={19} />
          <strong>{plant.areas[0]?.plant.name || 'Demo plant'}</strong>
          <span className={'feed ' + (online && !stale ? 'online' : '')}>
            {stale ? 'Stale' : online ? (plant.workspace.running ? 'Live' : 'Paused') : 'Reconnecting'}
          </span>
        </div>
        <div className="row">
          {writable ? (
            <>
              <small title={dateTime(plant.workspace.expiresAt)}>
                {owner ? 'Sandbox' : plant.workspace.role} until{' '}
                {new Date(plant.workspace.expiresAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </small>
              {owner && (
                <button onClick={() => setMode('Reset sandbox')}>
                  <RotateCcw size={15} />
                  Reset
                </button>
              )}
              <button onClick={() => setMode('Exit sandbox')}>
                <LogOut size={15} />
                Exit
              </button>
            </>
          ) : (
            <>
              <small>Read-only</small>
              <button className="primary" disabled={busy} onClick={() => start().catch(() => {})}>
                <FlaskConical size={16} />
                {busy ? 'Opening…' : 'Start sandbox'}
              </button>
            </>
          )}
          <button onClick={() => setMode(account ? 'Sign out' : 'Sign in')}>
            <UserRound size={16} />
            {account?.handle ?? 'Sign in'}
          </button>
        </div>
      </div>
      {['Reset sandbox', 'Exit sandbox'].includes(mode) && (
        <Editor
          title={mode}
          close={() => setMode('')}
          action={mode}
          submit={() => end(mode === 'Reset sandbox')}
        >
          {!owner ? (
            <p>Leave this sandbox? You will need a new pass to return.</p>
          ) : (
            <p>
              Your changes will be removed.{' '}
              {mode === 'Reset sandbox'
                ? 'Start with a fresh copy of the demo?'
                : 'Return to the shared demo?'}
            </p>
          )}
        </Editor>
      )}
      {mode === 'Delete account' && (
        <Editor
          title="Delete account?"
          action="Delete account"
          close={() => setMode('')}
          submit={() => run('account', 'DELETE')}
        >
          <p>
            This permanently removes the account and saved trend. The current sandbox remains separate.
          </p>
        </Editor>
      )}
      {['Register', 'Sign in', 'Sign out'].includes(mode) && (
        <Editor
          key={mode}
          title={mode}
          close={() => setMode('')}
          action={mode}
          submit={(e) =>
            run(
              'account/' + (account ? 'logout' : register ? 'register' : 'login'),
              'POST',
              fieldValues(e),
            )
          }
        >
          {account ? (
            <>
              <p>
                Sign out of {account.handle}? Your temporary sandbox stays in this browser until you
                exit or it expires.
              </p>
              <button type="button" className="danger" onClick={() => setMode('Delete account')}>
                Delete account
              </button>
            </>
          ) : (
            <>
              <p>
                Optional account for saving your preferred trend. Sandboxes expire after two hours. Use
                a unique passphrase. Password recovery is unavailable.
              </p>
              <Field
                required
                name="handle"
                label="Handle"
                pattern="[a-zA-Z0-9_]{3,32}"
                autoComplete="username"
              />
              <Field
                required
                name="password"
                label="Passphrase · 15 characters minimum"
                type="password"
                minLength={15}
                maxLength={128}
                autoComplete={register ? 'new-password' : 'current-password'}
              />
              <button type="button" onClick={() => setMode(register ? 'Sign in' : 'Register')}>
                {register ? 'Already registered? Sign in' : 'Create an account'}
              </button>
            </>
          )}
        </Editor>
      )}
    </>
  )
}
