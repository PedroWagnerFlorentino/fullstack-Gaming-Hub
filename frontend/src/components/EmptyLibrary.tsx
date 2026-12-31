import { FolderPlus, Gamepad2, RefreshCw } from "lucide-react"
import { useGames } from "../context/GamesContext"
import { useNavigation } from "../context/NavigationContext"

/** Tela da biblioteca sem nenhum jogo: primeiro uso ou falha ao carregar */
function EmptyLibrary() {
    const { error, fetchGames } = useGames()
    const { openTutorial, goTo } = useNavigation()

    return (
        <div className="surface mx-6 grid min-h-96 flex-1 place-items-center rounded-3xl border-dashed p-8 text-center">
            <div className="max-w-md">
                <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent">
                    <Gamepad2 className="size-8" />
                </div>
                <h1 className="font-display text-3xl font-bold text-foreground">
                    {error ? "Não deu para carregar seus jogos" : "Sua biblioteca está vazia"}
                </h1>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground-soft">
                    {error ?? "Escolha a pasta onde ficam seus jogos. O Gaming Hub encontra cada um e busca as capas."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {error
                        ? <button className="btn-primary" onClick={() => fetchGames().catch(() => { })}><RefreshCw className="size-4" /> Tentar de novo</button>
                        : (
                            <>
                                <button className="btn-primary" onClick={openTutorial}><FolderPlus className="size-4" /> Adicionar jogos</button>
                                <button className="btn-ghost" onClick={() => goTo("settings")}>Abrir Configurações</button>
                            </>
                        )}
                </div>
            </div>
        </div>
    )
}

export default EmptyLibrary
