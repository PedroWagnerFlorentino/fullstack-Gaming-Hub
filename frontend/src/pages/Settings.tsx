import type { ReactNode } from "react"
import { Cpu, ExternalLink, FolderOpen, Gamepad2, Info, Settings as SettingsIcon } from "lucide-react"
import FolderInput from "../components/FolderInput"
import EmulatorManager from "../components/EmulatorManager"

function Section({ icon, title, description, children }: { icon: ReactNode, title: string, description?: string, children: ReactNode }) {
    return (
        <section className="surface flex flex-col gap-5 p-6 sm:flex-row">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-500/20 text-accent-300 ring-1 ring-accent-300/20">
                {icon}
            </div>
            <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold text-white">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-slate-300">{description}</p>}
                <div className="mt-5">{children}</div>
            </div>
        </section>
    )
}

function Settings() {
    const about = [
        ["Aplicação", "Gaming Hub"],
        ["Versão", "0.6"],
        ["Autor", "Pedro"],
    ]

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-6 pb-4">

            {/* CABEÇALHO */}
            <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-linear-to-r from-base-800/70 via-base-800/40 to-accent-600/25 p-8 backdrop-blur-md">
                <Gamepad2 aria-hidden className="pointer-events-none absolute -right-6 -bottom-16 size-72 -rotate-12 text-accent-300/10" strokeWidth={1} />
                <div className="relative flex items-center gap-5">
                    <div className="grid size-16 place-items-center rounded-2xl bg-linear-to-br from-accent-400 to-accent-600 shadow-lg shadow-accent-500/40">
                        <SettingsIcon className="size-8 text-white" />
                    </div>
                    <div>
                        <h1 className="font-display text-4xl font-bold text-white">Configurações</h1>
                        <p className="mt-0.5 text-[15px] text-slate-300">Gerencie sua biblioteca, emuladores e informações do app.</p>
                    </div>
                </div>
            </header>

            <Section icon={<FolderOpen className="size-6" />} title="Biblioteca de jogos" description="Escolha uma pasta para adicionar os jogos encontrados nela.">
                <FolderInput />
            </Section>

            <Section icon={<Cpu className="size-6" />} title="Emuladores" description="Defina qual executável abre os jogos de cada plataforma.">
                <EmulatorManager />
            </Section>

            <Section icon={<Info className="size-6" />} title="Sobre">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {about.map(([label, value]) => (
                        <div key={label} className="rounded-xl border border-white/10 bg-base-950/35 p-4">
                            <p className="label">{label}</p>
                            <p className="mt-1.5 font-semibold text-white">{value}</p>
                        </div>
                    ))}
                    <a
                        href="https://github.com/PedroWagnerFlorentino/fullstack-Gaming-Hub"
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-xl border border-white/10 bg-base-950/35 p-4 transition hover:border-accent-400/50"
                    >
                        <p className="label">Repositório</p>
                        <p className="mt-1.5 flex items-center gap-1.5 font-semibold text-accent-300 group-hover:text-accent-200">
                            GitHub <ExternalLink className="size-3.5" />
                        </p>
                    </a>
                    <div className="col-span-2 rounded-xl border border-white/10 bg-base-950/35 p-4 md:col-span-4">
                        <p className="label">Stack</p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                            {["React", "TypeScript", "Tailwind CSS", "Vite", "FastAPI", "SQLite", "Electron (em breve)"].map(t => (
                                <span key={t} className="rounded-full border border-accent-300/20 bg-accent-500/10 px-3 py-1 text-xs text-slate-100">{t}</span>
                            ))}
                        </div>
                    </div>
                </div>
            </Section>
        </div>
    )
}

export default Settings
