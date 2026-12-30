import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
    Check, Clock, Cpu, Gamepad2, KeyRound, Layers, Link2, Loader2, Pencil, RefreshCw, Unplug, X,
} from "lucide-react"
import Avatar from "../components/ui/Avatar"
import GameDetailsModal from "../components/GameDetailModal"
import ThemePicker from "../components/ThemePicker"
import { platformInfo } from "../utils/platforms"
import { formatPlaytime } from "../utils/time"
import { StatCard } from "../components/StatsRow"
import { useProfile } from "../context/ProfileContext"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { deleteIgdbConfig, enrichGames, getEmulators, getStats, setIgdbConfig } from "../services/gameServices"
import type { Emulator, PlayStats } from "../types/Games"
import type { PageId } from "../App"

const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback

interface ProfilePageProps {
    onNavigate: (page: PageId) => void
}

function ProfilePage({ onNavigate }: ProfilePageProps) {
    const { allGames, loading, fetchGames } = useGames()
    const [emulators, setEmulators] = useState<Emulator[]>([])
    const [stats, setStats] = useState<PlayStats | null>(null)
    const [selectedId, setSelectedId] = useState<number | null>(null)

    useEffect(() => {
        fetchGames().catch(() => { })
        getEmulators().then(setEmulators).catch(() => { })
        getStats().then(setStats).catch(() => { })
    }, [fetchGames])

    const platformStats = useMemo(() => {
        const counts = new Map<string, number>()
        allGames.forEach(g => counts.set(g.platform, (counts.get(g.platform) ?? 0) + 1))
        return [...counts.entries()].sort((a, b) => b[1] - a[1])
    }, [allGames])

    const mostPlayed = stats?.most_played ?? []
    const showcase = allGames.filter(g => g.cover).slice(0, 6)

    return (
        <div className="mx-auto w-full max-w-6xl px-6 pb-4">
            <ProfileHeader covers={showcase.slice(0, 3).map(g => g.banner ?? g.cover!)} />

            {/* ESTATÍSTICAS */}
            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard tone="accent" icon={<Gamepad2 className="size-5" />} label="Jogos na biblioteca" value={loading ? "—" : allGames.length} />
                <StatCard tone="companion" icon={<Layers className="size-5" />} label="Plataformas" value={loading ? "—" : platformStats.length} />
                <StatCard tone="accent" icon={<Cpu className="size-5" />} label="Emuladores" value={emulators.length} />
                <StatCard tone="companion" icon={<Clock className="size-5" />} label="Tempo jogado" value={stats ? formatPlaytime(stats.total_seconds) : "—"} />
            </div>

            <Card title="Aparência" className="mt-6">
                <ThemePicker />
            </Card>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
                <div className="flex flex-col gap-6">
                {mostPlayed.length > 0 && (
                    <Card title="Mais jogados">
                        <div className="flex flex-col gap-4">
                            {mostPlayed.map(game => (
                                <Bar
                                    key={game.id}
                                    label={game.title}
                                    value={formatPlaytime(game.playtime_seconds)}
                                    percent={(game.playtime_seconds / mostPlayed[0].playtime_seconds) * 100}
                                />
                            ))}
                        </div>
                    </Card>
                )}

                {/* PLATAFORMAS */}
                <Card title="Coleção por plataforma">
                    {platformStats.length === 0 ? (
                        <EmptyState
                            text="Nenhum jogo na biblioteca ainda."
                            action={<button className="btn-ghost h-9 text-xs" onClick={() => onNavigate("settings")}>Adicionar jogos</button>}
                        />
                    ) : (
                        <div className="flex flex-col gap-4">
                            {platformStats.map(([platform, count]) => (
                                <Bar
                                    key={platform}
                                    label={platformInfo(platform).label}
                                    value={`${count} ${count === 1 ? "jogo" : "jogos"}`}
                                    percent={(count / allGames.length) * 100}
                                />
                            ))}
                        </div>
                    )}
                </Card>
                </div>

                {/* IGDB */}
                <IgdbCard />
            </div>

            {/* VITRINE */}
            {showcase.length > 0 && (
                <Card title="Vitrine" className="mt-6">
                    <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
                        {showcase.map(game => (
                            <button key={game.id} onClick={() => setSelectedId(game.id)} aria-label={`Ver detalhes de ${game.title}`} className="group text-left">
                                <div className="aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-border transition group-hover:ring-2 group-hover:ring-ring">
                                    <img src={game.cover!} alt={game.title} className="size-full object-cover transition duration-500 group-hover:scale-105" />
                                </div>
                                <p className="mt-2 line-clamp-1 text-xs text-foreground-soft group-hover:text-foreground">{game.title}</p>
                            </button>
                        ))}
                    </div>
                </Card>
            )}

            <GameDetailsModal
                game={allGames.find(game => game.id === selectedId) ?? null}
                onClose={() => setSelectedId(null)}
            />
        </div>
    )
}

function Bar({ label, value, percent }: { label: string, value: string, percent: number }) {
    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between gap-4 text-sm">
                <span className="truncate font-medium text-foreground-soft">{label}</span>
                <span className="shrink-0 text-xs text-muted">{value}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-inset">
                <div className="h-full rounded-full bg-linear-to-r from-primary to-ring" style={{ width: `${percent}%` }} />
            </div>
        </div>
    )
}

/* ─────────────── Cabeçalho com avatar + edição ─────────────── */

function ProfileHeader({ covers }: { covers: string[] }) {
    const { user, igdb, saveUser } = useProfile()
    const { showError, showSuccess } = useToast()
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState({ username: user.username, bio: user.bio })
    const [saving, setSaving] = useState(false)

    const startEdit = () => {
        setDraft({ username: user.username, bio: user.bio })
        setEditing(true)
    }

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

    return (
        <div className="surface overflow-hidden">
            {/* BANNER */}
            <div className="relative h-44 overflow-hidden bg-card">
                <div className="absolute inset-0 flex opacity-70 blur-sm saturate-125">
                    {covers.map(c => <img key={c} src={c} alt="" aria-hidden className="h-full flex-1 scale-125 object-cover" />)}
                </div>
                <div className="absolute inset-0 bg-linear-to-t from-popover via-popover/20 to-transparent" />
            </div>

            <div className="relative px-6 pb-6">
                <div className="-mt-12 flex flex-wrap items-end gap-5">
                    <Avatar name={editing ? draft.username : user.username} size="lg" className="ring-4 ring-popover" />

                    {!editing && (
                        <div className="min-w-0 flex-1 pb-1">
                            <h1 className="truncate font-display text-3xl font-bold text-foreground">{user.username}</h1>
                            <p className="mt-0.5 text-sm text-foreground-soft">{user.bio || "Sem bio ainda. Conte o que você gosta de jogar!"}</p>
                        </div>
                    )}

                    {!editing && (
                        <div className="flex items-center gap-3 pb-1">
                            <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:inline-flex
                                ${igdb?.configured ? "bg-success-soft text-success" : "bg-hover text-muted"}`}>
                                <span className={`size-1.5 rounded-full ${igdb?.configured ? "bg-success" : "bg-muted"}`} />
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

                        <div className="flex flex-col gap-2 md:col-span-2">
                            <div className="flex justify-between">
                                <label className="label" htmlFor="profile-bio">Bio</label>
                                <span className="text-[11px] text-muted">{draft.bio.length}/160</span>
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
                            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>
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
            if (result.total === 0) showSuccess(connected ? "Sua biblioteca ainda está vazia." : "Todos os jogos já têm capa!")
            else showSuccess(`${result.updated} de ${result.total} jogo(s) atualizados.` +
                (result.not_found ? `\n${result.not_found} não encontrado(s).` : "") +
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
                    ${connected ? "bg-success-soft text-success" : "bg-hover text-muted"}`}>
                    <span className={`size-1.5 rounded-full ${connected ? "bg-success" : "bg-muted"}`} />
                    {connected ? "Conectado" : "Desconectado"}
                </span>
            }
        >
            <p className="text-sm leading-relaxed text-muted">
                Opcional. As capas funcionam sem conta; o IGDB adiciona gêneros, sinopses, trailers e as capas de Nintendo Switch.
                Use as credenciais de um app criado no
                {" "}<a href="https://dev.twitch.tv/console/apps" target="_blank" rel="noreferrer" className="text-accent hover:underline">Twitch Developers</a>.
            </p>

            {connected && !showForm && (
                <div className="mt-4 flex flex-col gap-3">
                    <div className="flex items-center gap-3 rounded-xl border border-border bg-inset px-4 py-3">
                        <KeyRound className="size-4 text-muted" />
                        <div className="min-w-0 flex-1">
                            <p className="label">Client ID</p>
                            <p className="truncate font-mono text-xs text-foreground-soft">{maskId(igdb?.client_id)}</p>
                        </div>
                        <span className="rounded-md bg-hover px-2 py-0.5 text-[10px] text-muted">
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
                                className="btn-ghost h-10 flex-1 text-xs hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
                                onClick={disconnect}
                                disabled={busy !== null}
                            >
                                {busy === "disconnect" ? <Loader2 className="size-4 animate-spin" /> : <Unplug className="size-4" />} Desconectar
                            </button>
                        )}
                    </div>
                </div>
            )}

            {!connected && igdb && (
                <button className="btn-ghost mt-4 w-full" onClick={enrich} disabled={busy !== null}>
                    {busy === "enrich" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                    {busy === "enrich" ? "Buscando capas..." : "Buscar capas que faltam"}
                </button>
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
                <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    )
}

function EmptyState({ text, action }: { text: string, action?: ReactNode }) {
    return (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Gamepad2 className="size-8 text-muted" />
            <p className="text-sm text-muted">{text}</p>
            {action}
        </div>
    )
}

export default ProfilePage
