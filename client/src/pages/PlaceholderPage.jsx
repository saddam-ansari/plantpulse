function PlaceholderPage({ title, description }) {
    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-emerald-400">PlantPulse Workspace</p>

            <h1 className="mt-2 text-2xl font-bold text-white">
                {title}
            </h1>

            <p className="mt-3 text-sm text-slate-400">
                {description}
            </p>

            <div className="mt-8 rounded-lg border border-dashed border-slate-700 p-8 text-center">
                <p className="text-sm text-slate-300">
                    This module is planned for a future development phase.
                </p>
            </div>
        </section>
    )
}

export default PlaceholderPage