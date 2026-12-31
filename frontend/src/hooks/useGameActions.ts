import { launchGame } from "../services/gameServices"
import { useGames } from "../context/GamesContext"
import { useNavigation } from "../context/NavigationContext"
import { useToast } from "../context/ToastContext"
import { errorCode, errorMessage } from "../utils/errors"
import type { Game } from "../types/Games"

// erros que se resolvem cadastrando o emulador de novo
const EMULATOR_ERRORS = ["emulator_not_configured", "emulator_not_found"]

/** Ações de um jogo com aviso na tela. Usado pelo card, hero e modal. */
export function useGameActions() {
    const { fetchGames, setFavorite } = useGames()
    const { openEmulators } = useNavigation()
    const { clear, showError, showSuccess } = useToast()

    const play = async (game: Game) => {
        clear()
        try {
            await launchGame(game.id)
            showSuccess(`Iniciando ${game.title}, aguarde...`)
            fetchGames().catch(() => { }) // atualiza "jogando agora" e os recentes
        } catch (error) {
            showError(errorMessage(error, "Erro ao iniciar o jogo!"))
            if (EMULATOR_ERRORS.includes(errorCode(error) ?? "")) openEmulators(game.platform)
        }
    }

    const toggleFavorite = async (game: Game) => {
        try {
            await setFavorite(game.id, !game.is_favorite)
        } catch (error) {
            showError(errorMessage(error, "Não foi possível salvar o favorito."))
        }
    }

    return { play, toggleFavorite }
}
