import { Star } from "lucide-react"
import type { Game } from "../types/Games"
import { useGameActions } from "../hooks/useGameActions"

/** Estrela de favorito. Tamanho e posição vêm do className; onArt = em cima da arte de um jogo. */
function FavoriteButton({ game, className = "", onArt = false }: { game: Game, className?: string, onArt?: boolean }) {
    const { toggleFavorite } = useGameActions()
    const label = game.is_favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"

    return (
        <button
            type="button"
            onClick={() => toggleFavorite(game)}
            aria-pressed={game.is_favorite}
            aria-label={`${label}: ${game.title}`}
            title={label}
            className={className}
        >
            <Star className={`size-[18px] ${game.is_favorite ? `fill-current ${onArt ? "text-art-accent" : "text-accent"}` : ""}`} />
        </button>
    )
}

export default FavoriteButton
