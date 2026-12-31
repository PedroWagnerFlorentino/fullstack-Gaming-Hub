import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import Library from "./Library"
import GameFilters from "../components/GameFilters"
import GameDetailsModal from "../components/GameDetailModal"
import { useGames } from "../context/GamesContext"
import { useGameFilters } from "../hooks/useGameFilters"
import { searchGames } from "../utils/gameFilters"

/** Aparece no lugar de qualquer página enquanto houver texto na busca */
function SearchResults({ search }: { search: string }) {
    const { allGames, loading } = useGames()
    const [selectedId, setSelectedId] = useState<number | null>(null)
    const found = useMemo(() => searchGames(allGames, search), [allGames, search])
    const { visible, filters } = useGameFilters(found)

    return (
        <>
            <div className="mt-2 flex flex-wrap items-center gap-3 px-6">
                <h1 className="mr-auto min-w-0 truncate font-display text-3xl font-bold text-foreground">Resultados para "{search}"</h1>
                {found.length > 0 && <GameFilters {...filters} />}
            </div>

            {!loading && found.length === 0
                ? <p className="mt-16 text-center text-muted">Nenhum jogo com esse nome, plataforma ou gênero.</p>
                : (
                    <Library
                        title="Jogos encontrados"
                        icon={<Search className="size-6" />}
                        displayViewMode="grid"
                        games={visible}
                        loading={loading}
                        onOpenDetails={(game) => setSelectedId(game.id)}
                    />
                )}

            <GameDetailsModal
                game={allGames.find(game => game.id === selectedId) ?? null}
                onClose={() => setSelectedId(null)}
            />
        </>
    )
}

export default SearchResults
