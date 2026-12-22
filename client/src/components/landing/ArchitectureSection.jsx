const architectureLayers = [
    {
        number: '01',
        title: 'Frontend Layer',
        technology: 'React + Vite + Tailwind CSS',
        description:
            'Provides the user interface for dashboards, virtual equipment, process monitoring and interactive visualizations.',
    },
    {
        number: '02',
        title: 'Communication Layer',
        technology: 'REST API + Socket.IO',
        description:
            'Handles HTTP requests and real-time communication between the frontend and backend.',
    },
    {
        number: '03',
        title: 'Backend Layer',
        technology: 'Node.js + Express',
        description:
            'Manages application logic, authentication, validation, simulation processing and alarm evaluation.',
    },
    {
        number: '04',
        title: 'Simulation Engine',
        technology: 'JavaScript-based simulation',
        description:
            'Generates virtual instrument signals, equipment states and simulated process measurements.',
    },
    {
        number: '05',
        title: 'Data Layer',
        technology: 'PostgreSQL + Prisma',
        description:
            'Stores application configuration, equipment information, measurements, alarms and operational history.',
    },
]

function ArchitectureSection() {
    return (
        <section
            id="architecture"
            className="border-t border-slate-800 bg-slate-950"
        >
            <div className="mx-auto max-w-7xl px-6 py-24">
                <div className="mx-auto mb-14 max-w-2xl text-center">
                    <p className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
                        System Architecture
                    </p>

                    <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                        How <span className="text-emerald-400">PlantPulse</span> works
                    </h2>

                    <p className="mt-5 text-base leading-7 text-slate-400">
                        A modular architecture designed to connect the frontend,
                        backend, simulation engine and database into one platform.
                    </p>
                </div>
                <div className="mx-auto max-w-3xl">
                    {architectureLayers.map((layer, index) => (
                        <div key={layer.number}>
                            <article className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-emerald-500/40 sm:p-7">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">

                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-sm font-semibold text-emerald-400">
                                        {layer.number}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-lg font-semibold text-white">
                                            {layer.title}
                                        </h3>

                                        <p className="mt-1 text-sm font-medium text-emerald-400">
                                            {layer.technology}
                                        </p>

                                        <p className="mt-3 text-sm leading-6 text-slate-400">
                                            {layer.description}
                                        </p>
                                    </div>
                                </div>
                            </article>

                            {index !== architectureLayers.length - 1 && (
                                <div className="flex justify-center py-3">
                                    <span className="text-xl text-emerald-400">↓</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
                <p className="mt-10 text-center text-xs text-slate-500">
                    This diagram represents the planned PlantPulse software architecture.
                </p>
            </div>
        </section>
    )
}

export default ArchitectureSection