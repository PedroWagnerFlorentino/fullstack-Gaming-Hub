import type { ReactNode } from "react"
import { Cpu, ExternalLink, EyeOff, FolderOpen, Gamepad2, GraduationCap, Info, Settings as SettingsIcon } from "lucide-react"
import { version } from "../../package.json"
import FolderInput from "../components/FolderInput"
import EmulatorManager from "../components/EmulatorManager"
import IgnoredGames from "../components/IgnoredGames"
import { useNavigation } from "../context/NavigationContext"

function Section({ icon, title, description, children }: { icon: ReactNode, title: string, description?: string, children: ReactNode }) {
    return (
        <section className="surface flex flex-col gap-5 p-6 sm:flex-row">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent ring-1 ring-border">
                {icon}
            </div>
            <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-foreground-soft">{description}</p>}
                <div className="mt-5">{children}</div>
            </div>
        </section>
    )
}

function Settings() {
    const { openTutorial, emulatorRequest } = useNavigation()
    const about = [
        ["Aplicação", "Gaming Hub"],
        ["Versão", version],
        ["Autor", "Pedro"],
    ]

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-6 pb-4">

            {/* CABEÇALHO */}
            <header className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-r from-card to-accent-soft p-8 backdrop-blur-md">
                <Gamepad2 aria-hidden className="pointer-events-none absolute -right-6 -bottom-16 size-72 -rotate-12 text-accent/15" strokeWidth={1} />
                <div className="relative flex flex-wrap items-center gap-5">
                    <div className="grid size-16 place-items-center rounded-2xl bg-linear-to-br from-primary to-primary-end shadow-lg shadow-primary/40">
                        <SettingsIcon className="size-8 text-primary-foreground" />
                    </div>
                    <div>
                        <h1 className="font-display text-4xl font-bold text-foreground">Configurações</h1>
                        <p className="mt-0.5 text-[15px] text-foreground-soft">Gerencie sua biblioteca, emuladores e informações do app.</p>
                    </div>
                    <button className="btn-ghost ml-auto" onClick={openTutorial}><GraduationCap className="size-4" /> Rever tutorial</button>
                </div>
            </header>

            <Section icon={<FolderOpen className="size-6" />} title="Biblioteca de jogos" description="Escolha uma pasta para adicionar os jogos dela e de todas as subpastas.">
                <FolderInput />
            </Section>

            <Section icon={<Cpu className="size-6" />} title="Emuladores" description="Defina qual executável abre os jogos de cada plataforma.">
                {/* a key recria o formulário com a plataforma pedida */}
                <EmulatorManager key={emulatorRequest?.platform} />
            </Section>

            <Section icon={<EyeOff className="size-6" />} title="Jogos ignorados" description="Jogos que você removeu e que o scan não adiciona de novo.">
                <IgnoredGames />
            </Section>

            <Section icon={<Info className="size-6" />} title="Sobre">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {about.map(([label, value]) => (
                        <div key={label} className="rounded-xl border border-border bg-inset p-4">
                            <p className="label">{label}</p>
                            <p className="mt-1.5 font-semibold text-foreground">{value}</p>
                        </div>
                    ))}
                    <a
                        href="https://github.com/PedroWagnerFlorentino/fullstack-Gaming-Hub"
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-xl border border-border bg-inset p-4 transition hover:border-border-strong"
                    >
                        <p className="label">Repositório</p>
                        <p className="mt-1.5 flex items-center gap-1.5 font-semibold text-accent group-hover:text-accent">
                            GitHub <ExternalLink className="size-3.5" />
                        </p>
                    </a>
                    <div className="col-span-2 rounded-xl border border-border bg-inset p-4 md:col-span-4">
                        <p className="label">Stack</p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                            {["React", "TypeScript", "Tailwind CSS", "Vite", "FastAPI", "SQLite", "pywebview (em breve)"].map(t => (
                                <span key={t} className="rounded-full border border-border-strong bg-accent-soft px-3 py-1 text-xs text-foreground">{t}</span>
                            ))}
                        </div>
                    </div>
                </div>
            </Section>
        </div>
    )
}

export default Settings
