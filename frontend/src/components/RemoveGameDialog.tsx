import { createPortal } from "react-dom"
import { useEffect, useState } from "react"
import { Loader2, Trash2 } from "lucide-react"
import type { Game } from "../types/Games"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { errorMessage } from "../utils/errors"

interface RemoveGameDialogProps {
    game: Game
    onCancel: () => void
    onRemoved: () => void
}

function RemoveGameDialog({ game, onCancel, onRemoved }: RemoveGameDialogProps) {
    const { removeGame } = useGames()
    const { showError, showSuccess } = useToast()
    const [ignore, setIgnore] = useState(true) // começa na opção que não apaga nada
    const [removing, setRemoving] = useState(false)

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onCancel])

    const remove = async () => {
        setRemoving(true)
        try {
            await removeGame(game.id, ignore)
            showSuccess(ignore
                ? `${game.title} foi removido.\nPara trazer de volta: Configurações, Jogos ignorados.`
                : `${game.title} foi removido.`)
            onRemoved()
        } catch (error) {
            showError(errorMessage(error, "Não foi possível remover o jogo."))
            setRemoving(false)
        }
    }

    return createPortal(
        <div onClick={onCancel} className="animate-fade-in fixed inset-0 z-[55] grid place-items-center bg-art-veil/70 p-6">
            <div
                onClick={(e) => e.stopPropagation()}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="remove-title"
                className="animate-scale-in w-full max-w-lg rounded-3xl border border-border-strong bg-popover p-7 shadow-2xl shadow-shade/50"
            >
                <h2 id="remove-title" className="font-display text-2xl leading-tight font-bold text-foreground">Remover {game.title}?</h2>
                <p className="mt-2 text-sm leading-relaxed text-foreground-soft">O jogo sai da biblioteca, mas o arquivo dele continua no seu computador.</p>

                <label className="mt-5 flex cursor-pointer gap-3 rounded-2xl border border-border bg-inset p-4">
                    <input type="checkbox" checked={ignore} onChange={(e) => setIgnore(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-primary" />
                    <span>
                        <span className="block text-sm font-semibold text-foreground">Ignorar este jogo para sempre</span>
                        <span className="mt-1 block text-xs leading-relaxed text-foreground-soft">
                            {ignore
                                ? "Ele não volta quando a pasta for escaneada. As horas jogadas ficam guardadas, e você pode restaurar em Configurações."
                                : "As horas jogadas e o favorito são apagados, e o jogo volta se a pasta for escaneada de novo."}
                        </span>
                    </span>
                </label>

                <div className="mt-6 flex justify-end gap-3">
                    <button autoFocus className="btn-ghost" onClick={onCancel}>Cancelar</button>
                    <button className="btn-ghost border-danger/40 bg-danger-soft text-danger hover:border-danger" onClick={remove} disabled={removing}>
                        {removing ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Remover
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}

export default RemoveGameDialog
