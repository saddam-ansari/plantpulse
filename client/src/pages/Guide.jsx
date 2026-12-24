import { Link } from 'react-router-dom'

const exercises = [
  [
    'Read the plant',
    'Open the demo and inspect TK-101 on the left of the process diagram. The pump sends water through the filter and outlet valve to TK-103. Open Instruments, select FT-101 and change the history window to 24 hours.',
    '',
  ],
  [
    'Start a private exercise',
    'Select Start sandbox. Your browser receives a temporary session. The plant is copied with its latest twelve samples per sensor. Reset replaces this copy. Exit removes it. Both actions invalidate team passes.',
    'simulation',
  ],
  [
    'Connect signals to equipment',
    'On PLC-101, send 50% to the P-101 VFD speed reference (AO). Compare FT-101 flow (AI) after a scan. Send 0 to the pump command (DO) and confirm its running feedback (DI) switches to 0. Restore the pump before the next exercise.',
    'io-management',
  ],
  [
    'Test the low-level trip',
    'Run Low intake. LT-101 drops and P-101 stops. The trip blocks a restart. Select Normal operation, then start P-101 from I/O management.',
    'simulation',
  ],
  [
    'Handle an alarm',
    'Run Filter blockage and wait for two scans. Acknowledge the high pressure event. Restore normal operation and verify the event clears. Acknowledgement alone leaves the underlying pressure unchanged.',
    'alarms',
  ],
  [
    'Check signal quality',
    'Run Sensor failure. AIT-102 shows BAD and the chart hides its invalid value. Stale temperature marks TT-101 UNCERTAIN. Return to Normal operation to recover.',
    'instruments',
  ],
  [
    'Practise with a team',
    'Create a one-time pass in Team access. Give the private code to the intended participant. They can join from a separate browser session. Revoke a pass to end access early.',
    'team',
  ],
  [
    'Record maintenance',
    'Open a work order, change its status and record a calibration. Reports lists actions in the current workspace. Export a CSV before exiting the sandbox.',
    'maintenance',
  ],
]

export default function Guide() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link to="/" className="text-emerald-400">
        ← PlantPulse
      </Link>
      <h1 className="mt-8 text-4xl font-bold text-white">Water plant field guide</h1>
      <p className="my-5 text-slate-300">
        Practice with simulated equipment. No physical equipment is connected. The sandbox lasts two
        hours and needs no account.
      </p>
      {exercises.map(([title, body, route], i) => (
        <section className="border-t border-slate-700 py-6" key={title}>
          <h2 className="mb-2 text-xl font-semibold">
            {i + 1}. {title}
          </h2>
          <p className="mb-3 leading-7 text-slate-300">{body}</p>
          <Link className="text-emerald-400" to={'/demo/' + route}>
            Open {route.replace('-', ' ') || 'overview'} →
          </Link>
        </section>
      ))}
    </main>
  )
}
