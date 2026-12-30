import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react"
import type { Game } from "../types/Games"
import { getGames, getPlaying, patchFavorite, postGames } from "../services/gameServices"

const PLAYING_CHECK_MS = 5000

interface GameContextProps {
    allGames: Game[]
    loading: boolean // só na primeira busca; depois a lista atualiza sem piscar
    scanning: boolean
    error: string | null
    fetchGames: () => Promise<void>
    scanFolders: (folders: string[]) => Promise<{ count: number }>
    setFavorite: (id: number, isFavorite: boolean) => Promise<void>
}

const GamesContext = createContext<GameContextProps | undefined>(undefined)

export function GamesProvider({ children }: { children: ReactNode }) {
    const [allGames, setGames] = useState<Game[]>([])
    const [loading, setLoading] = useState(true)
    const [scanning, setScanning] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchGames = useCallback(async () => {
        setError(null)
        try {
            const dadosJson = await getGames()
            setGames(dadosJson)
        } catch (error) {
            setError(`Não foi possivel carregar os jogos: ${error}`)
            console.error(`Erro ao buscar jogos: ${error}`)
            throw error
        } finally {
            setLoading(false)
        }
    }, [])

    const scanFolders = useCallback(async (folders: string[]) => {
        setScanning(true)
        setError(null)
        try {
            const newGames = await postGames(folders)
            await fetchGames()
            return { count: newGames.length }
        } catch (error) {
            setError(`Erro ao cadastrar os jogos: ${error}`)
            console.error(`Erro ao cadastrar jogos: ${error}`)
            throw error
        } finally {
            setScanning(false)
        }
    }, [fetchGames])

    // muda na tela na hora; se o backend recusar, volta como estava
    const setFavorite = useCallback(async (id: number, isFavorite: boolean) => {
        const apply = (value: boolean) =>
            setGames(games => games.map(game => game.id === id ? { ...game, is_favorite: value } : game))
        apply(isFavorite)
        try {
            await patchFavorite(id, isFavorite)
        } catch (error) {
            apply(!isFavorite)
            throw error
        }
    }, [])

    // Descobre que o jogo fechou SÓ com o launcher em foco.
    // Durante o jogo a janela está sem foco: nenhum timer e nenhuma requisição.
    const playingIds = allGames.filter(game => game.is_playing).map(game => game.id).join(",")
    useEffect(() => {
        if (!playingIds) return
        let timer: number | undefined

        const check = async () => {
            const ids = await getPlaying().catch(() => null)
            if (ids && ids.join(",") !== playingIds) fetchGames().catch(() => { })
        }
        const stop = () => window.clearInterval(timer)
        const start = () => {
            stop()
            check()
            timer = window.setInterval(check, PLAYING_CHECK_MS)
        }

        if (document.hasFocus()) start()
        window.addEventListener("focus", start)
        window.addEventListener("blur", stop)
        return () => {
            stop()
            window.removeEventListener("focus", start)
            window.removeEventListener("blur", stop)
        }
    }, [playingIds, fetchGames])

    return (
        <GamesContext.Provider value={{ allGames, loading, scanning, error, fetchGames, scanFolders, setFavorite }}>
            {children}
        </GamesContext.Provider>
    )
}

export function useGames() {
  const context = useContext(GamesContext)
  if (!context) throw new Error("useGames deve ser usado dentro de um GamesProvider")
  return context
}
