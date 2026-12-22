const metrics = [
    {
        label: 'Total Equipment',
        value: '24',
        description: 'Registered virtual assets',
    },
    {
        label: 'Running Equipment',
        value: '18',
        description: 'Currently simulated as running',
    },
    {
        label: 'Active Alarms',
        value: '03',
        description: 'Illustrative alarm count',
    },
    {
        label: 'Healthy Instruments',
        value: '16',
        description: 'Simulated instrument status',
    },
]

function DashboardPage() {
    return (
        <div className="space-y-8">
            <section>
                <p className="text-sm text-emerald-400">Plant Overview</p>
                <h1 className="mt-2 text-2xl font-bold text-white">                    Industrial Dashboard                </h1>

                <p className="mt-2 text-sm text-slate-400">
                    Monitor your virtual plant, equipment and process activities.
                </p>
            </section>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {metrics.map((metric) => (
                    <div
                        key={metric.label}
                        className="rounded-xl border border-slate-800 bg-slate-900 p-5"
                    >
                        <p className="text-sm text-slate-400">{metric.label}</p>
                        <h2 className="mt-3 text-3xl font-bold text-white">{metric.value}</h2>
                        <p className="mt-2 text-xs text-slate-500">{metric.description}</p>
                    </div>
                ))}
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="text-lg font-semibold text-white">
                    Virtual Plant Workspace
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                    Your industrial simulation environment will appear here.
                    You will be able to monitor virtual tanks, pumps, motors,
                    valves, instruments and process signals.
                </p>

                <div className="mt-6 rounded-lg border border-dashed border-slate-700 p-8 text-center">
                    <p className="text-sm font-medium text-slate-300">
                        Process visualization coming soon
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                        All equipment and process values in this demo are simulated.
                    </p>
                </div>
            </section>
        </div>
    )
}

export default DashboardPage