import { createContext, useCallback, useContext, useState, type ReactNode } from "react"
import { markTutorialDone } from "../utils/tutorial"

export type PageId = "library" | "favorites" | "settings" | "profile"

interface NavigationProps {
    page: PageId
    /** Troca de página e limpa a busca */
    goTo: (page: PageId) => void
    search: string
    setSearch: (search: string) => void
    /** Abre Configurações já na parte de emuladores, com a plataforma escolhida */
    openEmulators: (platform: string) => void
    /** Pedido do openEmulators. É um objeto novo a cada pedido, mesmo repetindo a plataforma. */
    emulatorRequest: { platform: string } | null
    tutorialOpen: boolean
    openTutorial: () => void
    closeTutorial: () => void
}

const NavigationContext = createContext<NavigationProps | undefined>(undefined)

export function NavigationProvider({ children }: { children: ReactNode }) {
    const [page, setPage] = useState<PageId>("library")
    const [search, setSearch] = useState("")
    const [emulatorRequest, setEmulatorRequest] = useState<{ platform: string } | null>(null)
    const [tutorialOpen, setTutorialOpen] = useState(false)

    const goTo = useCallback((next: PageId) => {
        setPage(next)
        setSearch("")
        setEmulatorRequest(null)
    }, [])

    const openEmulators = useCallback((platform: string) => {
        goTo("settings")
        setEmulatorRequest({ platform })
    }, [goTo])

    const openTutorial = useCallback(() => setTutorialOpen(true), [])
    const closeTutorial = useCallback(() => {
        markTutorialDone()
        setTutorialOpen(false)
    }, [])

    return (
        <NavigationContext.Provider value={{
            page, goTo, search, setSearch,
            openEmulators, emulatorRequest,
            tutorialOpen, openTutorial, closeTutorial,
        }}>
            {children}
        </NavigationContext.Provider>
    )
}

export function useNavigation() {
    const context = useContext(NavigationContext)
    if (!context) throw new Error("useNavigation deve ser usado dentro de um NavigationProvider")
    return context
}
