import type { Emulator } from "../types/Games"
import { useState, useEffect } from "react"
import { Cpu, Loader2, Plus, Trash2 } from "lucide-react"
import { getEmulators, postEmulator, deleteEmulator } from "../services/gameServices"
import PathPicker from "./ui/PathPicker"
import { useToast } from "../context/ToastContext";

const PLATFORM_OPTIONS = [
    { value: "PlayStation2", label: "PlayStation 2" },
    { value: "Nintendo Switch", label: "Nintendo Switch" },
    { value: "Nintendo 3DS", label: "Nintendo 3DS" },
    { value: "Nintendo DS", label: "Nintendo DS" },
]

const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback

function EmulatorManager() {

    const { clear, showError, showSuccess } = useToast()

    const [emulators, setEmulators] = useState<Emulator[]>([])
    const [path, setPath] = useState("")
    const [platform, setPlatform] = useState("")
    const [saving, setSaving] = useState(false)

    const buscarEmuladores = async () => {
        try {
            setEmulators(await getEmulators())
        }
        catch (error) {
            showError(errorMessage(error, "Houve um erro ao buscar os emuladores!"))
        }
    }

    const registrarEmulador = async () => {
        clear()
        setSaving(true)
        try {
            await postEmulator(platform, path)
            await buscarEmuladores()
            showSuccess(`Emulador cadastrado para ${platform}`)
            setPlatform("")
            setPath("")
        }
        catch (error) {
            showError(errorMessage(error, "Houve um erro ao registrar o emulador!"))
        }
        finally {
            setSaving(false)
        }
    }

    const deletarEmulador = async (id: number) => {
        clear()
        try {
            await deleteEmulator(id)
            await buscarEmuladores()
            showSuccess("Emulador removido com sucesso!")
        }
        catch (error) {
            showError(errorMessage(error, "Erro ao deletar o emulador."))
        }
    }

    useEffect(() => {
        getEmulators()
            .then(setEmulators)
            .catch(() => showError("Não foi possível carregar os emuladores. O backend está rodando?"))
    }, [showError])

    return (
        <div>
            <form
                className="grid gap-4 xl:grid-cols-[200px_1fr_auto] xl:items-end"
                onSubmit={(e) => { e.preventDefault(); registrarEmulador() }}
            >
                <div className="flex flex-col gap-2">
                    <label className="label" htmlFor="emulator-platform">Plataforma</label>
                    <select
                        id="emulator-platform"
                        className="input appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 fill=%22none%22 stroke=%22%2394a3b8%22 stroke-width=%222%22 viewBox=%220 0 24 24%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[position:right_14px_center] bg-no-repeat pr-10"
                        value={platform}
                        onChange={(event) => setPlatform(event.target.value)}
                    >
                        <option value="" disabled>Selecione...</option>
                        {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value} className="bg-base-800">{p.label}</option>)}
                    </select>
                </div>

                <div className="flex flex-col gap-2">
                    <label className="label" htmlFor="emulator-path">Executável</label>
                    <PathPicker
                        id="emulator-path"
                        kind="executable"
                        value={path}
                        onChange={setPath}
                        placeholder="Clique para escolher o .exe do emulador"
                    />
                </div>

                <button type="submit" className="btn-primary" disabled={saving || !platform || !path}>
                    {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                    Registrar
                </button>
            </form>

            <div className="mt-5 flex flex-col gap-2 border-t border-white/10 pt-5">
                {emulators.length === 0 && (
                    <p className="py-4 text-center text-sm text-slate-400">Nenhum emulador cadastrado ainda.</p>
                )}
                {emulators.map(({ id, platform, emulator_path }) => (
                    <div key={id} className="group flex items-center gap-4 rounded-xl border border-white/10 bg-base-950/35 px-4 py-3 transition hover:border-white/20">
                        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-500/20 text-accent-300">
                            <Cpu className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-white">
                                {PLATFORM_OPTIONS.find(p => p.value === platform)?.label ?? platform}
                            </p>
                            <p className="truncate text-xs text-slate-400" title={emulator_path}>{emulator_path}</p>
                        </div>
                        <button
                            onClick={() => deletarEmulador(id)}
                            aria-label={`Remover emulador de ${platform}`}
                            className="grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-400"
                        >
                            <Trash2 className="size-4" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default EmulatorManager
