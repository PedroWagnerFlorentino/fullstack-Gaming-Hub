import { useState } from "react"
import { File, FolderOpen, Loader2, X } from "lucide-react"
import { pickExecutable, pickFolder } from "../../services/gameServices"
import { useToast } from "../../context/ToastContext"

interface PathPickerProps {
    kind: "folder" | "executable"
    value: string
    onChange: (path: string) => void
    placeholder?: string
    id?: string
}

/**
 * Campo que abre a janela nativa do sistema para escolher uma pasta ou um executável.
 * O caminho escolhido aparece no campo (somente leitura).
 */
function PathPicker({ kind, value, onChange, placeholder, id }: PathPickerProps) {
    const [opening, setOpening] = useState(false)
    const { showError } = useToast()

    const Icon = kind === "folder" ? FolderOpen : File

    const open = async () => {
        if (opening) return
        setOpening(true)
        try {
            const path = kind === "folder" ? await pickFolder() : await pickExecutable()
            if (path) onChange(path)
        } catch (error) {
            showError(error instanceof Error ? error.message : "Não foi possível abrir o seletor.")
        } finally {
            setOpening(false)
        }
    }

    return (
        <div className="flex gap-3">
            <button
                id={id}
                type="button"
                onClick={open}
                title={value || undefined}
                className="group flex h-11 min-w-0 flex-1 items-center gap-3 rounded-xl border border-border bg-inset px-4 text-left text-sm transition
                    hover:border-border-strong hover:bg-hover focus-visible:border-border-strong focus-visible:ring-4 focus-visible:ring-accent-soft focus-visible:outline-none"
            >
                <Icon className="size-[18px] shrink-0 text-accent" />
                <span className={`truncate ${value ? "text-foreground" : "text-muted"}`}>
                    {value || placeholder || (kind === "folder" ? "Nenhuma pasta selecionada" : "Nenhum arquivo selecionado")}
                </span>
                {value && (
                    <span
                        role="button"
                        aria-label="Limpar"
                        onClick={(e) => { e.stopPropagation(); onChange("") }}
                        className="ml-auto grid size-6 shrink-0 place-items-center rounded-full text-muted hover:bg-hover hover:text-foreground"
                    >
                        <X className="size-3.5" />
                    </span>
                )}
            </button>
            <button type="button" className="btn-ghost w-48 shrink-0 whitespace-nowrap" onClick={open} disabled={opening}>
                {opening ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
                {kind === "folder" ? "Escolher pasta" : "Escolher arquivo"}
            </button>
        </div>
    )
}

export default PathPicker
