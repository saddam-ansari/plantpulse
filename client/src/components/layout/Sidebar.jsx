import { Link, NavLink } from 'react-router-dom'

const navigationItems = [
    { label: 'Overview', path: '/demo', icon: '◫' },
    { label: 'Equipment', path: '/demo/equipment', icon: '⚙' },
    { label: 'Instruments', path: '/demo/instruments', icon: '◉' },
    { label: 'I/O Management', path: '/demo/io-management', icon: '⌘' },
    { label: 'Alarms', path: '/demo/alarms', icon: '⚠' },
    { label: 'Simulation', path: '/demo/simulation', icon: '▶' },
    { label: 'Maintenance', path: '/demo/maintenance', icon: '🔧' },
    { label: 'Reports', path: '/demo/reports', icon: '▤' },
]

function Sidebar() {
    return (
        <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 p-5">
            <div className="mb-10">
                <Link to="/" className="block">
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                        Plant<span className="text-emerald-400">Pulse</span>
                    </h1>

                    <p className="mt-1 text-xs text-slate-400">
                        Industrial Simulation Platform
                    </p>
                </Link>

                <Link
                    to="/"
                    className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-emerald-400 transition hover:text-emerald-300"
                >
                    <span>←</span>
                    Back to Website
                </Link>
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Workspace
            </p>

            <nav className="flex flex-col gap-1">
                {navigationItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/demo'}
                        className={({ isActive }) =>
                            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                            }`
                        }
                    >
                        <span className="w-5 text-center">{item.icon}</span>
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="mt-auto border-t border-slate-800 pt-5">
                <p className="text-xs text-slate-500">PlantPulse</p>
                <p className="mt-1 text-xs text-slate-400">Demo environment</p>
            </div>
        </aside>
    )
}

export default Sidebar