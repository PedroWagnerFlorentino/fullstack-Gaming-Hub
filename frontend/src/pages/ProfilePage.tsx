import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
    Check, Cpu, Gamepad2, KeyRound, Layers, Link2, Loader2, Pencil, RefreshCw, Sparkles, Unplug, X,
} from "lucide-react"
import Avatar from "../components/ui/Avatar"
import { AVATAR_COLOR_LABELS, AVATAR_GRADIENTS } from "../components/ui/avatarColors"
import { platformInfo } from "../utils/platforms"
import { StatCard } from "../components/StatsRow"
import { useProfile } from "../context/ProfileContext"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { deleteIgdbConfig, enrichGames, getEmulators, setIgdbConfig } from "../services/gameServices"
import type { AvatarColor, Emulator, UserProfile } from "../types/Games"
import type { PageId } from "../App"

const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback

// cores das barras de plataforma (em ordem)
const BAR_COLORS = [
    "from-accent-600 to-accent-400",
    "from-glow-500 to-glow-400",
    "from-pink-500 to-pink-400",
    "from-emerald-500 to-emerald-400",
    "from-amber-500 to-amber-400",
]

interface ProfilePageProps {
    onNavigate: (page: PageId) => void
}

function ProfilePage({ onNavigate }: ProfilePageProps) {
    const { allGames, loading, fetchGames } = useGames()
    const [emulators, setEmulators] = useState<Emulator[]>([])

    useEffect(() => {
        fetchGames().catch(() => { })
        getEmulators().then(setEmulators).catch(() => { })
    }, [fetchGames])

    const platformStats = useMemo(() => {
        const counts = new Map<string, number>()
        allGames.forEach(g => counts.set(g.platform, (counts.get(g.platform) ?? 0) + 1))
        return [...counts.entries()].sort((a, b) => b[1] - a[1])
    }, [allGames])

    const withMetadata = allGames.filter(g => g.cover).length
    const metadataPct = allGames.length ? Math.round((withMetadata / allGames.length) * 100) : 0
    const showcase = allGames.filter(g => g.cover).slice(0, 6)

    return (
        <div className="mx-auto w-full max-w-6xl px-6 pb-4">
            <ProfileHeader covers={showcase.slice(0, 3).map(g => g.banner ?? g.cover!)} />

            {/* ESTATÍSTICAS */}
            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard tone="accent" icon={<Gamepad2 className="size-5" />} label="Jogos na biblioteca" value={loading ? "—" : allGames.length} />
                <StatCard tone="cyan" icon={<Layers className="size-5" />} label="Plataformas" value={loading ? "—" : platformStats.length} />
                <StatCard tone="pink" icon={<Cpu className="size-5" />} label="Emuladores" value={emulators.length} />
                <StatCard tone="amber" icon={<Sparkles className="size-5" />} label="Com metadados" value={loading ? "—" : `${metadataPct}%`} />
            </div>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
                {/* PLATAFORMAS */}
                <Card title="Coleção por plataforma">
                    {platformStats.length === 0 ? (
                        <EmptyState
                            text="Nenhum jogo na biblioteca ainda."
                            action={<button className="btn-ghost h-9 text-xs" onClick={() => onNavigate("settings")}>Adicionar jogos</button>}
                        />
                    ) : (
                        <div className="flex flex-col gap-4">
                            {platformStats.map(([platform, count], i) => (
                                <div key={platform}>
                                    <div className="mb-1.5 flex items-center justify-between text-sm">
                                        <span className="font-medium text-slate-200">{platformInfo(platform).label}</span>
                                        <span className="text-xs text-slate-400">{count} {count === 1 ? "jogo" : "jogos"}</span>
                                    </div>
                                    <div className="h-2.5 overflow-hidden rounded-full bg-base-950/50">
                                        <div
                                            className={`h-full rounded-full bg-linear-to-r transition-[width] duration-700 ${BAR_COLORS[i % BAR_COLORS.length]}`}
                                            style={{ width: `${(count / allGames.length) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* IGDB */}
                <IgdbCard />
            </div>

            {/* VITRINE */}
            {showcase.length > 0 && (
                <Card title="Vitrine" className="mt-6">
                    <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                        {showcase.map(game => (
                            <div key={game.id} className="group">
                                <div className="aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-white/10 transition group-hover:ring-2 group-hover:ring-accent-400">
                                    <img src={game.cover!} alt={game.title} className="size-full object-cover transition duration-500 group-hover:scale-105" />
                                </div>
                                <p className="mt-2 line-clamp-1 text-xs text-slate-300 group-hover:text-white">{game.title}</p>
                            </div>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    )
}

/* ─────────────── Cabeçalho com avatar + edição ─────────────── */

function ProfileHeader({ covers }: { covers: string[] }) {
    const { user, igdb, saveUser, previewAccent } = useProfile()
    const { showError, showSuccess } = useToast()
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState<UserProfile>(user)
    const [saving, setSaving] = useState(false)

    const startEdit = () => {
        setDraft(user)
        setEditing(true)
    }

    const cancelEdit = () => {
        previewAccent(null) // volta para a cor salva
        setEditing(false)
    }

    const chooseColor = (color: AvatarColor) => {
        setDraft({ ...draft, avatar_color: color })
        previewAccent(color) // o app inteiro já muda de cor como prévia
    }

    // sai da página no meio da edição → descarta a prévia de cor
    useEffect(() => () => previewAccent(null), [previewAccent])

    const save = async () => {
        setSaving(true)
        try {
            await saveUser(draft)
            showSuccess("Perfil atualizado!")
            setEditing(false)
        } catch (error) {
            showError(errorMessage(error, "Não foi possível salvar o perfil."))
        } finally {
            setSaving(false)
        }
    }

    const shown = editing ? draft : user

    return (
        <div className="surface overflow-hidden">
            {/* BANNER */}
            <div className="relative h-44 overflow-hidden bg-base-800">
                <div className="absolute inset-0 flex opacity-70 blur-sm saturate-125">
                    {covers.map(c => <img key={c} src={c} alt="" aria-hidden className="h-full flex-1 scale-125 object-cover" />)}
                </div>
                <div className={`absolute inset-0 bg-linear-to-br opacity-50 mix-blend-overlay ${AVATAR_GRADIENTS[shown.avatar_color]}`} />
                <div className="absolute inset-0 bg-linear-to-t from-base-850/90 via-base-850/20 to-transparent" />
            </div>

            <div className="relative px-6 pb-6">
                <div className="-mt-12 flex flex-wrap items-end gap-5">
                    <Avatar name={shown.username} color={shown.avatar_color} size="lg" className="ring-4 ring-base-800" />

                    {!editing && (
                        <div className="min-w-0 flex-1 pb-1">
                            <h1 className="truncate font-display text-3xl font-bold text-white">{user.username}</h1>
                            <p className="mt-0.5 text-sm text-slate-300">{user.bio || "Sem bio ainda. Conte o que você gosta de jogar!"}</p>
                        </div>
                    )}

                    {!editing && (
                        <div className="flex items-center gap-3 pb-1">
                            <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:inline-flex
                                ${igdb?.configured ? "bg-emerald-500/15 text-emerald-300" : "bg-white/[0.06] text-slate-400"}`}>
                                <span className={`size-1.5 rounded-full ${igdb?.configured ? "bg-emerald-400" : "bg-slate-500"}`} />
                                {igdb?.configured ? "IGDB conectado" : "IGDB desconectado"}
                            </span>
                            <button className="btn-ghost h-10" onClick={startEdit}>
                                <Pencil className="size-4" /> Editar perfil
                            </button>
                        </div>
                    )}
                </div>

                {/* FORMULÁRIO DE EDIÇÃO */}
                {editing && (
                    <form
                        className="animate-fade-in mt-5 grid gap-4 md:grid-cols-2"
                        onSubmit={(e) => { e.preventDefault(); save() }}
                    >
                        <div className="flex flex-col gap-2">
                            <label className="label" htmlFor="profile-name">Nome de usuário</label>
                            <input
                                id="profile-name"
                                className="input"
                                maxLength={24}
                                value={draft.username}
                                onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="label">Cor do perfil e do app</span>
                            <div className="flex h-11 items-center gap-3">
                                {(Object.keys(AVATAR_GRADIENTS) as AvatarColor[]).map(color => (
                                    <button
                                        key={color}
                                        type="button"
                                        aria-label={`Cor ${AVATAR_COLOR_LABELS[color]}`}
                                        title={AVATAR_COLOR_LABELS[color]}
                                        onClick={() => chooseColor(color)}
                                        className={`grid size-8 place-items-center rounded-full bg-linear-to-br transition ${AVATAR_GRADIENTS[color]}
                                            ${draft.avatar_color === color ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-base-800" : "opacity-70 hover:opacity-100"}`}
                                    >
                                        {draft.avatar_color === color && <Check className="size-4 text-white" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 md:col-span-2">
                            <div className="flex justify-between">
                                <label className="label" htmlFor="profile-bio">Bio</label>
                                <span className="text-[11px] text-slate-400">{draft.bio.length}/160</span>
                            </div>
                            <textarea
                                id="profile-bio"
                                rows={2}
                                maxLength={160}
                                className="input h-auto resize-none py-3"
                                placeholder="Ex: Fã de RPG e jogos de plataforma."
                                value={draft.bio}
                                onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                            />
                        </div>

                        <div className="flex justify-end gap-3 md:col-span-2">
                            <button type="button" className="btn-ghost" onClick={cancelEdit}>
                                <X className="size-4" /> Cancelar
                            </button>
                            <button type="submit" className="btn-primary" disabled={saving || !draft.username.trim()}>
                                {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Salvar
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}

/* ─────────────── Conexão com o IGDB ─────────────── */

function IgdbCard() {
    const { igdb, setIgdb } = useProfile()
    const { fetchGames } = useGames()
    const { clear, showError, showSuccess } = useToast()

    const [clientId, setClientId] = useState("")
    const [clientSecret, setClientSecret] = useState("")
    const [busy, setBusy] = useState<"connect" | "disconnect" | "enrich" | null>(null)
    const [showForm, setShowForm] = useState(false)

    const connected = igdb?.configured ?? false

    const connect = async () => {
        clear()
        setBusy("connect")
        try {
            setIgdb(await setIgdbConfig(clientId, clientSecret))
            setClientId("")
            setClientSecret("")
            setShowForm(false)
            showSuccess("IGDB conectado com sucesso!")
        } catch (error) {
            showError(errorMessage(error, "Não foi possível conectar ao IGDB."))
        } finally {
            setBusy(null)
        }
    }

    const disconnect = async () => {
        clear()
        setBusy("disconnect")
        try {
            setIgdb(await deleteIgdbConfig())
            showSuccess("Credenciais removidas.")
        } catch (error) {
            showError(errorMessage(error, "Não foi possível remover as credenciais."))
        } finally {
            setBusy(null)
        }
    }

    const enrich = async () => {
        clear()
        setBusy("enrich")
        try {
            const result = await enrichGames()
            await fetchGames()
            if (result.total === 0) showSuccess("Todos os jogos já têm metadados!")
            else showSuccess(`${result.updated} de ${result.total} jogo(s) atualizados.` +
                (result.stopped_early ? "\nO IGDB parou de responder, tente de novo mais tarde." : ""))
        } catch (error) {
            showError(errorMessage(error, "Erro ao atualizar os metadados."))
        } finally {
            setBusy(null)
        }
    }

    return (
        <Card
            title="Conexão IGDB"
            action={
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold
                    ${connected ? "bg-emerald-500/15 text-emerald-300" : "bg-white/[0.06] text-slate-400"}`}>
                    <span className={`size-1.5 rounded-full ${connected ? "animate-pulse bg-emerald-400" : "bg-slate-500"}`} />
                    {connected ? "Conectado" : "Desconectado"}
                </span>
            }
        >
            <p className="text-sm leading-relaxed text-slate-400">
                O IGDB fornece capas, gêneros, sinopses e trailers dos seus jogos. Use as credenciais de um app criado no
                {" "}<a href="https://dev.twitch.tv/console/apps" target="_blank" rel="noreferrer" className="text-accent-300 hover:underline">Twitch Developers</a>.
            </p>

            {connected && !showForm && (
                <div className="mt-4 flex flex-col gap-3">
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-base-900/60 px-4 py-3">
                        <KeyRound className="size-4 text-slate-500" />
                        <div className="min-w-0 flex-1">
                            <p className="label">Client ID</p>
                            <p className="truncate font-mono text-xs text-slate-300">{maskId(igdb?.client_id)}</p>
                        </div>
                        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-400">
                            {igdb?.source === "env" ? "via .env" : "salvo no app"}
                        </span>
                    </div>

                    <button className="btn-primary w-full" onClick={enrich} disabled={busy !== null}>
                        {busy === "enrich" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                        {busy === "enrich" ? "Buscando metadados..." : "Atualizar metadados da biblioteca"}
                    </button>

                    <div className="flex gap-3">
                        <button className="btn-ghost h-10 flex-1 text-xs" onClick={() => setShowForm(true)} disabled={busy !== null}>
                            <Link2 className="size-4" /> Trocar credenciais
                        </button>
                        {igdb?.source === "database" && (
                            <button
                                className="btn-ghost h-10 flex-1 text-xs hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-300"
                                onClick={disconnect}
                                disabled={busy !== null}
                            >
                                {busy === "disconnect" ? <Loader2 className="size-4 animate-spin" /> : <Unplug className="size-4" />} Desconectar
                            </button>
                        )}
                    </div>
                </div>
            )}

            {(!connected || showForm) && (
                <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); connect() }}>
                    <input
                        className="input"
                        placeholder="Client ID"
                        autoComplete="off"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                    />
                    <input
                        className="input"
                        type="password"
                        placeholder="Client Secret"
                        autoComplete="off"
                        value={clientSecret}
                        onChange={(e) => setClientSecret(e.target.value)}
                    />
                    <div className="flex gap-3">
                        {showForm && (
                            <button type="button" className="btn-ghost flex-1" onClick={() => setShowForm(false)}>Cancelar</button>
                        )}
                        <button type="submit" className="btn-primary flex-1" disabled={busy !== null || !clientId.trim() || !clientSecret.trim()}>
                            {busy === "connect" ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />} Conectar
                        </button>
                    </div>
                </form>
            )}
        </Card>
    )
}

function maskId(id?: string | null) {
    if (!id) return "—"
    return id.length <= 8 ? id : `${id.slice(0, 4)}••••••••${id.slice(-4)}`
}

/* ─────────────── Helpers visuais ─────────────── */

function Card({ title, action, className = "", children }: { title: string, action?: ReactNode, className?: string, children: ReactNode }) {
    return (
        <section className={`surface p-5 ${className}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-white">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    )
}

function EmptyState({ text, action }: { text: string, action?: ReactNode }) {
    return (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Gamepad2 className="size-8 text-slate-600" />
            <p className="text-sm text-slate-400">{text}</p>
            {action}
        </div>
    )
}

export default ProfilePage
