import { useEffect, useState } from "react"
import { ChevronDown, Clock } from "lucide-react"
import type { Game, PlaySession } from "../types/Games"
import { getSessions } from "../services/gameServices"
import { formatDay, formatPlaytime } from "../utils/time"

const SHORT_LIST = 3
const FULL_LIST = 100

/** Tempo total e últimas sessões. Use com key={game.id} para recomeçar a cada jogo. */
function PlayHistory({ game }: { game: Game }) {
    const [sessions, setSessions] = useState<PlaySession[]>([])
    const [expanded, setExpanded] = useState(false)

    // busca uma a mais que o necessário só para saber se existe "ver mais"
    useEffect(() => {
        let canceled = false
        getSessions(game.id, expanded ? FULL_LIST : SHORT_LIST + 1)
            .then(list => { if (!canceled) setSessions(list) })
            .catch(() => { }) // sem histórico o resto do modal funciona igual
        return () => { canceled = true }
    }, [game.id, expanded])

    if (sessions.length === 0) return null

    const visible = expanded ? sessions : sessions.slice(0, SHORT_LIST)

    return (
        <div className="rounded-2xl border border-border bg-inset p-3 text-xs text-foreground-soft">
            <p className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                <Clock className="size-4 shrink-0 text-accent" /> {formatPlaytime(game.playtime_seconds)} de jogo
            </p>
            <ul className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {visible.map(session => (
                    <li key={session.id} className="flex justify-between">
                        <span>{formatDay(session.started_at)}</span>
                        <span>{formatPlaytime(session.duration_seconds)}</span>
                    </li>
                ))}
            </ul>
            {sessions.length > SHORT_LIST && (
                <button
                    type="button"
                    onClick={() => setExpanded(prev => !prev)}
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-accent"
                >
                    {expanded ? "Ver menos" : "Ver mais"}
                    <ChevronDown className={`size-3.5 transition ${expanded ? "rotate-180" : ""}`} />
                </button>
            )}
        </div>
    )
}

export default PlayHistory
