import type { Emulator } from "../types/Games"
import { useState, useEffect, useId, useRef } from "react"
import { ChevronDown, Cpu, Loader2, Plus, Trash2 } from "lucide-react"
import { getEmulators, postEmulator, deleteEmulator } from "../services/gameServices"
import PathPicker from "./ui/PathPicker"
import { useNavigation } from "../context/NavigationContext"
import { useToast } from "../context/ToastContext"
import { useBackendOnline } from "../services/backendStatus"
import { errorMessage, isOffline } from "../utils/errors"
import { PLATFORM_OPTIONS, platformInfo } from "../utils/platforms"

function EmulatorManager() {

    const { clear, showError, showSuccess } = useToast()
    const { emulatorRequest, tutorialOpen } = useNavigation()
    const online = useBackendOnline()
    const formRef = useRef<HTMLFormElement>(null)
    const fieldId = useId() // o tutorial pode estar aberto por cima desta mesma tela

    const [emulators, setEmulators] = useState<Emulator[]>([])
    const [path, setPath] = useState("")
    const [platform, setPlatform] = useState(emulatorRequest?.platform ?? "")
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
            showSuccess(`Emulador cadastrado para ${platformInfo(platform).label}`)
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

    // tutorialOpen: ao fechar o tutorial, mostra o que foi cadastrado nele
    useEffect(() => {
        if (!online) return
        getEmulators()
            .then(setEmulators)
            .catch(error => {
                if (!isOffline(error)) showError(errorMessage(error, "Não foi possível carregar os emuladores."))
            })
    }, [online, tutorialOpen, showError])

    // veio de um "Jogar" sem emulador: a plataforma já está escolhida, falta mostrar o formulário
    useEffect(() => {
        if (!emulatorRequest) return
        // espera a troca de página terminar, porque ela volta a rolagem para o topo
        setTimeout(() => formRef.current?.scrollIntoView({ block: "center" }))
    }, [emulatorRequest])

    return (
        <div>
            <form
                ref={formRef}
                className="flex flex-col gap-4"
                onSubmit={(e) => { e.preventDefault(); registrarEmulador() }}
            >
                <div className="flex flex-col gap-2">
                    <label className="label" htmlFor={`${fieldId}-platform`}>Plataforma</label>
                    <div className="relative max-w-xs">
                        <select
                            id={`${fieldId}-platform`}
                            className="input appearance-none pr-10"
                            value={platform}
                            onChange={(event) => setPlatform(event.target.value)}
                        >
                            <option value="" disabled>Selecione...</option>
                            {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value} className="bg-popover">{p.label}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
                    </div>
                </div>

                <div className="flex flex-col gap-2">
                    <label className="label" htmlFor={`${fieldId}-path`}>Executável</label>
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="min-w-0 flex-1">
                            <PathPicker
                                id={`${fieldId}-path`}
                                kind="executable"
                                value={path}
                                onChange={setPath}
                                placeholder="Clique para escolher o .exe do emulador"
                            />
                        </div>
                        <button type="submit" className="btn-primary shrink-0 sm:w-40" disabled={saving || !platform || !path}>
                            {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                            Registrar
                        </button>
                    </div>
                </div>
            </form>

            <div className="mt-5 flex flex-col gap-2 border-t border-border pt-5">
                {emulators.length === 0 && (
                    <p className="py-4 text-center text-sm text-muted">Nenhum emulador cadastrado ainda.</p>
                )}
                {emulators.map(({ id, platform, emulator_path }) => (
                    <div key={id} className="group flex items-center gap-4 rounded-xl border border-border bg-inset px-4 py-3 transition hover:border-border-strong">
                        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                            <Cpu className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-foreground">
                                {platformInfo(platform).label}
                            </p>
                            <p className="truncate text-xs text-muted" title={emulator_path}>{emulator_path}</p>
                        </div>
                        <button
                            onClick={() => deletarEmulador(id)}
                            aria-label={`Remover emulador de ${platform}`}
                            className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger"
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
