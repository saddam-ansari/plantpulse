const features = [
    {
        number: '01',
        icon: '⚙',
        title: 'Equipment Monitoring',
        description:
            'Explore virtual industrial equipment including pumps, motors, tanks and control valves with simulated operating states.',
        status: 'Planned',
    },
    {
        number: '02',
        icon: '◉',
        title: 'Instrumentation',
        description:
            'Understand virtual pressure, temperature, level and flow instruments with engineering units and signal values.',
        status: 'Planned',
    },
    {
        number: '03',
        icon: '⌘',
        title: 'I/O Management',
        description:
            'Explore simulated analog and digital input/output channels, including signal scaling and quality states.',
        status: 'Planned',
    },
    {
        number: '04',
        icon: '⚠',
        title: 'Alarm Management',
        description:
            'Explore process alarm conditions, priorities, acknowledgement and alarm history in a virtual environment.',
        status: 'Planned',
    },
    {
        number: '05',
        icon: '▶',
        title: 'Process Simulation',
        description:
            'Learn basic industrial process behaviour through virtual equipment, operating conditions and control logic.',
        status: 'Planned',
    },
    {
        number: '06',
        icon: '▤',
        title: 'Reports & Trends',
        description:
            'Explore simulated measurement trends, historical process data and operational activity reports.',
        status: 'Planned',
    },
]

function FeaturesSection() {
    return (
        <section
            id="features"
            className="border-t border-slate-800 bg-slate-900/40"
        >
            <div className="mx-auto max-w-7xl px-6 py-24">
                <div className="mx-auto mb-14 max-w-2xl text-center">
                    <p className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
                        Platform Capabilities
                    </p>
                    <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                        Everything you need to explore
                        <span className="text-emerald-400"> industrial automation</span>
                    </h2>
                    <p className="mt-5 text-base leading-7 text-slate-400">
                        PlantPulse brings industrial monitoring concepts into one
                        software-based simulation environment for learning and exploration.
                    </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map((feature) => (
                        <article
                            key={feature.number}
                            className="group rounded-xl border border-slate-800 bg-slate-950 p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/40"
                        >
                            <div className="flex items-center justify-between">
                                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/10 text-xl text-emerald-400">
                                    {feature.icon}
                                </span>

                                <span className="text-xs font-medium text-slate-600">
                                    {feature.number}
                                </span>
                            </div>

                            <h3 className="mt-6 text-lg font-semibold text-white">
                                {feature.title}
                            </h3>

                            <p className="mt-3 min-h-20 text-sm leading-6 text-slate-400">
                                {feature.description}
                            </p>

                            <div className="mt-5 border-t border-slate-800 pt-4">
                                <span className="text-xs font-medium text-amber-400">
                                    {feature.status}
                                </span>
                            </div>
                        </article>
                    ))}
                </div>
                <p className="mt-10 text-center text-xs text-slate-500">
                    These capabilities describe the planned platform scope.
                    All process values and equipment states will be simulated.
                </p>
            </div>
        </section>
    )
}

export default FeaturesSection