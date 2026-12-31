import { useState } from "react"
import { KeyRound, Link2, Loader2, RefreshCw, Unplug } from "lucide-react"
import Card from "./ui/Card"
import { useProfile } from "../context/ProfileContext"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { deleteIgdbConfig, enrichGames, setIgdbConfig } from "../services/gameServices"
import { errorMessage } from "../utils/errors"

/** Conexão com o IGDB. Usado no Perfil e no tutorial. */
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

export default IgdbCard
