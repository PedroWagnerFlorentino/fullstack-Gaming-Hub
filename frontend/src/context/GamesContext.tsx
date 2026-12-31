import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react"
import type { Game, PendingRom, RomChoice, ScanResult } from "../types/Games"
import { addGames, deleteGame, getGames, getPlaying, patchFavorite, patchIgnored, patchPlatform, postGames } from "../services/gameServices"
import { useBackendOnline } from "../services/backendStatus"
import { errorMessage, isOffline } from "../utils/errors"
import { useToast } from "./ToastContext"

const PLAYING_CHECK_MS = 5000

interface GameContextProps {
    allGames: Game[]
    loading: boolean // até a primeira lista chegar; depois ela atualiza sem piscar
    scanning: boolean
    error: string | null
    fetchGames: () => Promise<void>
    scanFolders: (folders: string[]) => Promise<ScanResult>
    /** Arquivos do último scan que servem para mais de um console */
    pendingRoms: PendingRom[]
    addPending: (choices: RomChoice[]) => Promise<ScanResult>
    dismissPending: () => void
    changePlatform: (id: number, platform: string) => Promise<void>
    setFavorite: (id: number, isFavorite: boolean) => Promise<void>
    /** Tira da biblioteca. Com ignore, o scan nunca mais adiciona e dá para restaurar depois. */
    removeGame: (id: number, ignore: boolean) => Promise<void>
    restoreGame: (id: number) => Promise<void>
}

const GamesContext = createContext<GameContextProps | undefined>(undefined)

export function GamesProvider({ children }: { children: ReactNode }) {
    const [allGames, setGames] = useState<Game[]>([])
    const [loading, setLoading] = useState(true)
    const [scanning, setScanning] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [pendingRoms, setPendingRoms] = useState<PendingRom[]>([])
    const online = useBackendOnline()
    const { showError } = useToast()

    const fetchGames = useCallback(async () => {
        try {
            const dadosJson = await getGames()
            setGames(dadosJson)
            setError(null)
            setLoading(false)
        } catch (error) {
            setError(errorMessage(error, "Não foi possível carregar os jogos."))
            console.error(`Erro ao buscar jogos: ${error}`)
            // backend fora do ar: continua "carregando", para não parecer que a biblioteca está vazia
            if (!isOffline(error)) setLoading(false)
            throw error
        }
    }, [])

    // busca ao abrir o app e de novo sempre que o backend volta
    useEffect(() => {
        if (!online) return
        fetchGames().catch(error => {
            if (!isOffline(error)) showError(errorMessage(error, "Não foi possível carregar os jogos."))
        })
    }, [online, fetchGames, showError])

    const scanFolders = useCallback(async (folders: string[]) => {
        setScanning(true)
        setError(null)
        try {
            const result = await postGames(folders)
            setPendingRoms(result.pending)
            await fetchGames()
            return result
        } catch (error) {
            setError(`Erro ao cadastrar os jogos: ${error}`)
            console.error(`Erro ao cadastrar jogos: ${error}`)
            throw error
        } finally {
            setScanning(false)
        }
    }, [fetchGames])

    const dismissPending = useCallback(() => setPendingRoms([]), [])

    const addPending = useCallback(async (choices: RomChoice[]) => {
        const result = await addGames(choices)
        dismissPending()
        await fetchGames()
        return result
    }, [dismissPending, fetchGames])

    const changePlatform = useCallback(async (id: number, platform: string) => {
        await patchPlatform(id, platform)
        await fetchGames()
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

    const removeGame = useCallback(async (id: number, ignore: boolean) => {
        await (ignore ? patchIgnored(id, true) : deleteGame(id))
        setGames(games => games.filter(game => game.id !== id))
    }, [])

    const restoreGame = useCallback(async (id: number) => {
        await patchIgnored(id, false)
        await fetchGames()
    }, [fetchGames])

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
        <GamesContext.Provider value={{
            allGames, loading, scanning, error, fetchGames, scanFolders, setFavorite, removeGame, restoreGame,
            pendingRoms, addPending, dismissPending, changePlatform,
        }}>
            {children}
        </GamesContext.Provider>
    )
}

export function useGames() {
  const context = useContext(GamesContext)
  if (!context) throw new Error("useGames deve ser usado dentro de um GamesProvider")
  return context
}
