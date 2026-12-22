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
                        Explore Industrial Monitoring with{' '}
                        <span className="text-emerald-400">PlantPulse</span>
                    </h1>

                    <p className="mt-6 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
                        Explore a virtual industrial environment for monitoring
                        equipment, instruments, process signals and alarms.
                        Learn industrial automation concepts through interactive
                        software simulation.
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
                        Software-only simulation. No physical industrial equipment
                        is connected or controlled.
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

                    <div className="mt-5 grid grid-cols-2 gap-3">
                        {[
                            { label: 'Equipment', value: '24' },
                            { label: 'Running', value: '18' },
                            { label: 'Active Alarms', value: '03' },
                            { label: 'Instruments', value: '16' },
                        ].map((metric) => (
                            <div
                                key={metric.label}
                                className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                            >
                                <p className="text-xs text-slate-400">
                                    {metric.label}
                                </p>

                                <p className="mt-2 text-2xl font-bold text-white">
                                    {metric.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-5">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-slate-300">
                                Process Status
                            </p>

                            <span className="text-xs text-emerald-400">
                                Simulation preview
                            </span>
                        </div>

                        <div className="mt-5 flex items-end gap-2">
                            {[35, 55, 45, 70, 60, 85, 65, 90, 72, 80, 58, 75].map(
                                (height, index) => (
                                    <div
                                        key={index}
                                        className="flex-1 rounded-t-sm bg-emerald-500/70"
                                        style={{ height: `${height}px` }}
                                    />
                                ),
                            )}
                        </div>

                        <p className="mt-3 text-xs text-slate-500">
                            Illustrative process activity — not live plant data.
                        </p>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default HeroSection