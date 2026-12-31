import { useMemo, useState } from "react"
import { Star } from "lucide-react"
import Library from "./Library"
import GameDetailsModal from "../components/GameDetailModal"
import GameFilters from "../components/GameFilters"
import { useGames } from "../context/GamesContext"
import { useGameFilters } from "../hooks/useGameFilters"

function FavoritesPage() {
    const { allGames, loading } = useGames()
    const [selectedId, setSelectedId] = useState<number | null>(null)
    const favorites = useMemo(() => allGames.filter(game => game.is_favorite), [allGames])
    const { visible, filters } = useGameFilters(favorites)

    return (
        <>
            {!loading && favorites.length === 0 ? (
                <div className="surface mx-6 mt-2 grid h-72 place-items-center border-dashed text-center">
                    <div>
                        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
                            <Star className="size-7" />
                        </div>
                        <p className="font-display text-2xl font-bold text-foreground">Nenhum favorito ainda</p>
                        <p className="mt-1 text-sm text-foreground-soft">Clique na estrela de um jogo para ele aparecer aqui.</p>
                    </div>
                </div>
            ) : (
                <>
                <div className="flex justify-end px-6"><GameFilters {...filters} /></div>
                <Library
                    title="Favoritos"
                    icon={<Star className="size-6" />}
                    displayViewMode="grid"
                    games={visible}
                    loading={loading}
                    onOpenDetails={(game) => setSelectedId(game.id)}
                />
                </>
            )}

            <GameDetailsModal
                game={allGames.find(game => game.id === selectedId) ?? null}
                onClose={() => setSelectedId(null)}
            />
        </>
    )
}

export default FavoritesPage
