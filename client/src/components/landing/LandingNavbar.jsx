import { useState } from 'react'
import { Link } from 'react-router-dom'

function LandingNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const closeMenu = () => {
    setIsMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Link
          to="/"
          onClick={closeMenu}
          className="text-2xl font-bold tracking-tight"
        >
          <span className="text-white">Plant</span>
          <span className="text-emerald-400">Pulse</span>
        </Link>
        <div className="hidden items-center gap-8 md:flex">
          <Link to="/docs" className="text-sm text-slate-300 hover:text-white">Field guide</Link>
          <a
            href="#features"
            className="text-sm text-slate-400 transition hover:text-white"
          >
            Features
          </a>

          <a
            href="#architecture"
            className="text-sm text-slate-400 transition hover:text-white"
          >
            Architecture
          </a>

          <a
            href="https://github.com/saddam-ansari/plantpulse"
            target="_blank"
            rel="noreferrer"
            className="text-sm text-slate-400 transition hover:text-white"
          >
            GitHub
          </a>
        </div>
        <Link
          to="/demo"
          className="hidden rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 md:inline-flex"
        >
          Explore Demo
        </Link>
        <button
          type="button"
          onClick={() => setIsMenuOpen((previous) => !previous)}
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-xl text-white transition hover:bg-slate-800 md:hidden"
        >
          {isMenuOpen ? '✕' : '☰'}
        </button>
      </nav>
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-slate-800 bg-slate-950 px-6 py-5 md:hidden"
        >
          <div className="flex flex-col gap-5">

            <Link to="/docs" className="text-sm text-slate-300">Field guide</Link>
            <a
              href="#features"
              onClick={closeMenu}
              className="text-sm text-slate-300 transition hover:text-emerald-400"
            >
              Features
            </a>

            <a
              href="#architecture"
              onClick={closeMenu}
              className="text-sm text-slate-300 transition hover:text-emerald-400"
            >
              Architecture
            </a>

            <a
              href="https://github.com/saddam-ansari/plantpulse"
              target="_blank"
              rel="noreferrer"
              className="text-sm text-slate-300 transition hover:text-emerald-400"
            >
              GitHub
            </a>

            <Link
              to="/demo"
              onClick={closeMenu}
              className="rounded-lg bg-emerald-500 px-4 py-3 text-center text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Explore Demo
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

export default LandingNavbar