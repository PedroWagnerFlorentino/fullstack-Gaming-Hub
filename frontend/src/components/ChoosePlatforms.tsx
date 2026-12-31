import { createPortal } from "react-dom"
import { useEffect, useState } from "react"
import { ChevronDown, Loader2, Plus } from "lucide-react"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { errorMessage } from "../utils/errors"
import { platformInfo } from "../utils/platforms"

interface PlatformSelectProps {
    label: string // lido por leitores de tela
    empty: string // texto de quando nada foi escolhido
    value: string
    options: string[]
    onChange: (platform: string) => void
}

function PlatformSelect({ label, empty, value, options, onChange }: PlatformSelectProps) {
    return (
        <div className="relative w-52 shrink-0">
            <select aria-label={label} className="input appearance-none pr-10" value={value} onChange={(e) => onChange(e.target.value)}>
                <option value="" className="bg-popover">{empty}</option>
                {options.map(platform => <option key={platform} value={platform} className="bg-popover">{platformInfo(platform).label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
        </div>
    )
}

/** Depois do scan: pergunta o console dos arquivos que nem o conteúdo nem a pasta identificaram */
function ChoosePlatforms() {
    const { pendingRoms, addPending, dismissPending } = useGames()
    const { showError, showSuccess } = useToast()
    const [choices, setChoices] = useState<Record<string, string>>({}) // caminho → console; vazio = não adicionar
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") dismissPending() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [dismissPending])

    const chosen = pendingRoms.filter(rom => choices[rom.rom_path])
    const allOptions = [...new Set(pendingRoms.flatMap(rom => rom.options))]
    // só mostra um console em "todos" enquanto todos os arquivos estiverem nele
    const [first] = pendingRoms
    const common = pendingRoms.every(rom => choices[rom.rom_path] === choices[first.rom_path]) ? choices[first.rom_path] ?? "" : ""

    const chooseForAll = (platform: string) =>
        setChoices(Object.fromEntries(pendingRoms
            .filter(rom => rom.options.includes(platform))
            .map(rom => [rom.rom_path, platform])))

    const save = async () => {
        setSaving(true)
        try {
            const { added } = await addPending(chosen.map(rom => ({ rom_path: rom.rom_path, platform: choices[rom.rom_path] })))
            showSuccess(`${added} ${added === 1 ? "jogo adicionado" : "jogos adicionados"} à biblioteca!`)
        } catch (error) {
            showError(errorMessage(error, "Não foi possível adicionar os jogos."))
            setSaving(false)
        }
    }

    return createPortal(
        <div className="animate-fade-in fixed inset-0 z-[55] grid place-items-center bg-art-veil/70 p-6">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="choose-title"
                className="animate-scale-in flex max-h-[85vh] w-full max-w-3xl flex-col rounded-3xl border border-border-strong bg-popover shadow-2xl shadow-shade/50"
            >
                <header className="p-7 pb-5">
                    <h2 id="choose-title" className="font-display text-2xl leading-tight font-bold text-foreground">De qual console são estes jogos?</h2>
                    <p className="mt-2 text-sm leading-relaxed text-foreground-soft">
                        O formato destes arquivos serve para mais de um console. Para o próximo scan reconhecer sozinho,
                        guarde os jogos em uma pasta com o nome do console, como "ps2" ou "psp".
                    </p>
                    {pendingRoms.length > 1 && (
                        <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-border bg-inset py-3 pr-3 pl-4">
                            <span className="text-sm font-semibold text-foreground">Usar o mesmo para todos ({pendingRoms.length})</span>
                            <PlatformSelect label="Console para todos os arquivos" empty="Escolher um por um" value={common} options={allOptions} onChange={chooseForAll} />
                        </div>
                    )}
                </header>

                <ul className="flex-1 divide-y divide-border overflow-y-auto border-y border-border px-7">
                    {pendingRoms.map(({ rom_path, options }) => {
                        const file = rom_path.split(/[\\/]/).pop()
                        return (
                            <li key={rom_path} className="flex items-center gap-4 py-3">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-foreground" title={file}>{file}</p>
                                    <p className="truncate text-xs text-muted" title={rom_path}>{rom_path}</p>
                                </div>
                                <PlatformSelect
                                    label={`Console de ${file}`}
                                    empty="Não adicionar"
                                    value={choices[rom_path] ?? ""}
                                    options={options}
                                    onChange={(platform) => setChoices({ ...choices, [rom_path]: platform })}
                                />
                            </li>
                        )
                    })}
                </ul>

                <footer className="flex justify-end gap-3 p-7 pt-5">
                    <button className="btn-ghost" onClick={dismissPending} disabled={saving}>Agora não</button>
                    <button className="btn-primary" onClick={save} disabled={saving || chosen.length === 0}>
                        {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                        {chosen.length === 0 ? "Adicionar" : `Adicionar ${chosen.length} ${chosen.length === 1 ? "jogo" : "jogos"}`}
                    </button>
                </footer>
            </div>
        </div>,
        document.body
    )
}

export default ChoosePlatforms
