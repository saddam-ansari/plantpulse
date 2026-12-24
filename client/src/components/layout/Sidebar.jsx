import { Link, NavLink } from 'react-router-dom'
import {
  Users,
  Factory,
  Activity,
  LayoutDashboard,
  Cog,
  Gauge,
  CircuitBoard,
  BellRing,
  SlidersHorizontal,
  Wrench,
  ChartNoAxesCombined,
  ArrowLeft,
  X,
} from 'lucide-react'

const links = [
  ['', 'Overview', LayoutDashboard],
  ['plants', 'Plants and areas', Factory],
  ['equipment', 'Equipment', Cog],
  ['instruments', 'Instruments', Gauge],
  ['io-management', 'I/O management', CircuitBoard],
  ['alarms', 'Alarms', BellRing],
  ['simulation', 'Simulation', SlidersHorizontal],
  ['maintenance', 'Maintenance', Wrench],
  ['reports', 'Reports', ChartNoAxesCombined],
  ['team', 'Team access', Users],
]

export default function Sidebar({ open, close, alarms }) {
  return (
    <>
      {open && <button className="backdrop" onClick={close} aria-label="Close navigation" />}
      <aside className={open ? 'visible-menu' : ''}>
        <div className="row spread">
          <Link to="/" className="brand">
            <Activity size={25} /> PlantPulse
          </Link>
          <button className="menu" aria-label="Close" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <div className="eyebrow">Operations</div>
        <nav>
          {links.map(([route, label, Icon]) => (
            <NavLink key={label} end={!route} to={route ? '/demo/' + route : '/demo'} onClick={close}>
              <Icon size={18} />
              {label}
              {route === 'alarms' && alarms > 0 && <b>{alarms}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="side-end">
          <small>Virtual plant · Simulation only</small>
          <Link to="/docs">Field guide</Link>
          <Link to="/">
            <ArrowLeft size={16} /> Back to website
          </Link>
        </div>
      </aside>
    </>
  )
}
