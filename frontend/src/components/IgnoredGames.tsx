import { useEffect, useState } from "react"
import { Gamepad2, Undo2 } from "lucide-react"
import type { IgnoredGame } from "../types/Games"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { getIgnoredGames } from "../services/gameServices"
import { useBackendOnline } from "../services/backendStatus"
import { errorMessage } from "../utils/errors"
import { platformInfo } from "../utils/platforms"

function IgnoredGames() {
    const { allGames, restoreGame } = useGames()
    const { showError, showSuccess } = useToast()
    const [ignored, setIgnored] = useState<IgnoredGame[]>([])
    const online = useBackendOnline()

    // a biblioteca mudou de tamanho: algum jogo pode ter sido ignorado ou restaurado
    useEffect(() => {
        if (online) getIgnoredGames().then(setIgnored).catch(() => { })
    }, [online, allGames.length])

    const restore = async (game: IgnoredGame) => {
        try {
            await restoreGame(game.id)
            showSuccess(`${game.title} voltou para a biblioteca.`)
        } catch (error) {
            showError(errorMessage(error, "Não foi possível restaurar o jogo."))
        }
    }

    if (ignored.length === 0) return <p className="text-sm text-muted">Nenhum jogo ignorado. Para remover um jogo, abra os detalhes dele.</p>

    return (
        <div className="flex flex-col gap-2">
            {ignored.map(game => (
                <div key={game.id} className="flex items-center gap-4 rounded-xl border border-border bg-inset px-4 py-3">
                    <div className="grid h-12 w-9 shrink-0 place-items-center overflow-hidden rounded-md bg-accent-soft text-accent">
                        {game.cover ? <img src={game.cover} alt="" className="size-full object-cover" /> : <Gamepad2 className="size-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{game.title}</p>
                        <p className="truncate text-xs text-muted" title={game.rom_path}>{platformInfo(game.platform).label}, {game.rom_path}</p>
                    </div>
                    <button className="btn-ghost h-9 shrink-0 text-xs" onClick={() => restore(game)}><Undo2 className="size-4" /> Restaurar</button>
                </div>
            ))}
        </div>
    )
}

export default IgnoredGames
