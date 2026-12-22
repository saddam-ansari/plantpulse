import { Link } from 'react-router-dom'

function LandingFooter() {
    return (
        <footer className="border-t border-slate-800 bg-slate-950">
            <div className="mx-auto max-w-7xl px-6 py-12">
                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                        <Link to="/" className="text-2xl font-bold tracking-tight">
                            <span className="text-white">Plant</span>
                            <span className="text-emerald-400">Pulse</span>
                        </Link>

                        <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">
                            An industrial monitoring and automation simulation
                            platform built for learning and exploration.
                        </p>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">
                            Platform
                        </h3>

                        <ul className="mt-4 space-y-3 text-sm text-slate-400">
                            <li>
                                <a href="#features" className="transition hover:text-emerald-400">
                                    Features
                                </a>
                            </li>

                            <li>
                                <a href="#architecture" className="transition hover:text-emerald-400">
                                    Architecture
                                </a>
                            </li>

                            <li>
                                <Link to="/demo" className="transition hover:text-emerald-400">
                                    Explore Demo
                                </Link>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">
                            Project
                        </h3>

                        <ul className="mt-4 space-y-3 text-sm text-slate-400">
                            <li>
                                <a
                                    href="https://github.com/saddam-ansari/plantpulse"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="transition hover:text-emerald-400"
                                >
                                    GitHub Repository
                                </a>
                            </li>

                            <li>
                                <a
                                    href="https://github.com/saddam-ansari/plantpulse/issues"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="transition hover:text-emerald-400"
                                >
                                    Report an Issue
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">
                            Important
                        </h3>

                        <p className="mt-4 text-sm leading-6 text-slate-400">
                            PlantPulse is a software-only educational simulation.
                            It does not connect to or control physical industrial
                            equipment or safety systems.
                        </p>
                    </div>
                </div>
                <div className="mt-12 flex flex-col gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500">
                        © {new Date().getFullYear()} PlantPulse. All rights reserved.
                    </p>

                    <p className="text-xs text-slate-500">
                        Built for industrial learning and simulation.
                    </p>
                </div>
            </div>
        </footer>
    )
}

export default LandingFooter