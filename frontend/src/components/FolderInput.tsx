import { useGames } from "../context/GamesContext";
import { useState } from "react"
import { Loader2, ScanSearch } from "lucide-react";
import { useToast } from "../context/ToastContext";
import PathPicker from "./ui/PathPicker";

function FolderInput() {
    const [folder, setFolder] = useState("")
    const { scanning, scanFolders } = useGames()

    const { clear, showError, showSuccess } = useToast()

    const handleScan = async () => {
        clear()
        try {
            const { added, pending } = await scanFolders([folder])
            if (added > 0) showSuccess(`${added} ${added === 1 ? "jogo adicionado" : "jogos adicionados"} à biblioteca!`)
            else if (pending.length === 0) showSuccess("Nenhum jogo novo encontrado nessa pasta.")
            setFolder("")
        } catch (error) {
            showError(error instanceof Error ? error.message : "Erro ao buscar os jogos!")
        }
    }

    return (
        <div className="flex flex-col gap-3 sm:flex-row">
            <div className="min-w-0 flex-1">
                <PathPicker kind="folder" value={folder} onChange={setFolder} placeholder="Clique para escolher a pasta dos seus jogos" />
            </div>
            <button className="btn-primary shrink-0 sm:w-40" onClick={handleScan} disabled={scanning || !folder}>
                {scanning ? <Loader2 className="size-4 animate-spin" /> : <ScanSearch className="size-4" />}
                {scanning ? "Escaneando..." : "Escanear"}
            </button>
        </div>
    )
}

export default FolderInput
