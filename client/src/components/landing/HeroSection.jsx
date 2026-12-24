import ProcessDiagram from '../ProcessDiagram'
import { Link } from 'react-router-dom'

function HeroSection() {
    return (
        <section className="relative overflow-hidden">
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 lg:grid-cols-2 lg:py-32">
                <div>
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        <span className="text-xs font-medium text-emerald-400">
                            Industrial Simulation Platform
                        </span>
                    </div>

                    <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                        Run a virtual water plant with{' '}
                        <span className="text-emerald-400">PlantPulse</span>
                    </h1>

                    <p className="mt-6 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
                        Watch flow, tank levels and alarms in the shared demo. Start your own two-hour sandbox to change pump speeds, simulate a blocked filter and see how the plant responds. No login required.
                    </p>

                    <div className="mt-8 flex flex-wrap gap-4">
                        <Link
                            to="/demo"
                            className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                        >
                            Explore Live Demo
                        </Link>

                        <a
                            href="https://github.com/saddam-ansari/plantpulse"
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-900"
                        >
                            View on GitHub
                        </a>
                    </div>

                    <p className="mt-5 text-xs text-slate-500">
                        Software-only simulation. No physical industrial equipment is connected or controlled.
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-2xl shadow-black/30 sm:p-6">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                        <div>
                            <p className="text-sm font-semibold text-white">
                                Virtual Plant Overview
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                Illustrative simulation preview
                            </p>
                        </div>

                        <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                            Simulated
                        </span>
                    </div>

                    <div className="preview mt-6 rounded-xl bg-slate-950 py-8">
                        <ProcessDiagram inlet={68} storage={78} flow={125} pressure={7.3} running valve dosing/>
                    </div>
                    <div className="mt-6 flex justify-around text-center">
                        {[[5, 'Areas'], [13, 'Equipment'], [15, 'Instruments'], [34, 'I/O channels']].map(([value, label]) =>
                            <div key={label}>
                                <strong className="text-xl text-white">{value}</strong>
                                <p className="text-xs text-slate-400">{label}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default HeroSection
