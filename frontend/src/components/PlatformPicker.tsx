import { useState } from "react"
import { ChevronDown, Gamepad2, Loader2 } from "lucide-react"
import type { Game } from "../types/Games"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { errorMessage } from "../utils/errors"
import { PLATFORM_OPTIONS, platformInfo } from "../utils/platforms"

/** Etiqueta do console que também é um campo de escolha: corrige um jogo que entrou no console errado */
function PlatformPicker({ game }: { game: Game }) {
    const { changePlatform } = useGames()
    const { showError, showSuccess } = useToast()
    const [saving, setSaving] = useState(false)
    const { label, color } = platformInfo(game.platform)

    const change = async (platform: string) => {
        setSaving(true)
        try {
            await changePlatform(game.id, platform)
            showSuccess(`${game.title} agora está em ${platformInfo(platform).label}.`)
        } catch (error) {
            showError(errorMessage(error, "Não foi possível trocar o console."))
        } finally {
            setSaving(false)
        }
    }

    return (
        <label
            title="Trocar o console"
            className="relative inline-flex items-center gap-2 rounded-lg border border-border bg-hover py-1 pr-2.5 pl-1 text-sm font-semibold text-foreground transition
                focus-within:ring-2 focus-within:ring-ring hover:border-border-strong"
        >
            <span className={`grid size-6 place-items-center rounded-md text-primary-foreground ${color}`}><Gamepad2 className="size-3.5" /></span>
            {label}
            {saving ? <Loader2 className="size-3.5 animate-spin text-muted" /> : <ChevronDown className="size-3.5 text-muted" />}
            {/* o select de verdade fica invisível por cima: o clique e o teclado funcionam como em qualquer campo */}
            <select
                aria-label="Console do jogo"
                className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                value={game.platform}
                onChange={(e) => change(e.target.value)}
                disabled={saving || game.is_playing}
            >
                {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value} className="bg-popover text-foreground">{p.label}</option>)}
            </select>
        </label>
    )
}

export default PlatformPicker
