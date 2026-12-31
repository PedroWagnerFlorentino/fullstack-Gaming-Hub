import { useEffect } from "react"
import { Loader2 } from "lucide-react"
import { pingBackend } from "../services/gameServices"
import { useBackendOnline } from "../services/backendStatus"

const RETRY_MS = 3000

/** Aviso fixo no topo enquanto o backend não responde. Some sozinho quando ele volta. */
function OfflineBanner() {
    const online = useBackendOnline()

    // só tenta de novo quando está fora do ar E com a janela em foco
    useEffect(() => {
        if (online) return
        const retry = () => { if (document.hasFocus()) pingBackend() }
        const timer = window.setInterval(retry, RETRY_MS)
        window.addEventListener("focus", retry)
        return () => {
            window.clearInterval(timer)
            window.removeEventListener("focus", retry)
        }
    }, [online])

    if (online) return null

    return (
        <div role="alert" className="flex shrink-0 items-center gap-3 border-b border-danger/40 bg-danger-soft px-6 py-2.5 text-sm text-foreground">
            <Loader2 className="size-4 shrink-0 animate-spin text-danger" />
            <p className="min-w-0 flex-1">
                <strong className="font-semibold">O serviço do Gaming Hub não está respondendo.</strong> Tentando reconectar, seus jogos voltam sozinhos.
            </p>
            <button onClick={() => pingBackend()} className="shrink-0 font-semibold underline-offset-4 hover:underline">Tentar agora</button>
        </div>
    )
}

export default OfflineBanner
