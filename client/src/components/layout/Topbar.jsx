function Topbar() {
    return (
        <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900/70 px-6">
            <div>
                <h2 className="text-sm font-semibold text-white">
                    Industrial Operations
                </h2>
                <p className="text-xs text-slate-400">
                    Virtual plant monitoring
                </p>
            </div>
            <div className="flex items-center gap-4">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                    Simulation Mode
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-white">
                    D
                </div>
            </div>
        </header>
    )
}

export default Topbar