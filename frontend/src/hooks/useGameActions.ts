import { launchGame } from "../services/gameServices"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import type { Game } from "../types/Games"

/** Ações de um jogo com aviso na tela. Usado pelo card, hero e modal. */
export function useGameActions() {
    const { fetchGames, setFavorite } = useGames()
    const { clear, showError, showSuccess } = useToast()

    const play = async (game: Game) => {
        clear()
        try {
            await launchGame(game.id)
            showSuccess(`Iniciando ${game.title}, aguarde...`)
            fetchGames().catch(() => { }) // atualiza "jogando agora" e os recentes
        } catch (error) {
            showError(error instanceof Error ? error.message : "Erro ao iniciar o jogo!")
        }
    }

    const toggleFavorite = async (game: Game) => {
        try {
            await setFavorite(game.id, !game.is_favorite)
        } catch (error) {
            showError(error instanceof Error ? error.message : "Não foi possível salvar o favorito.")
        }
    }

    return { play, toggleFavorite }
}
