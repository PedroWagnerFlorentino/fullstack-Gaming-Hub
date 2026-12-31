import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import type { IgdbStatus, UserProfile } from "../types/Games"
import { getIgdbStatus, getUserProfile, updateUserProfile } from "../services/gameServices"
import { useBackendOnline } from "../services/backendStatus"
import { applyTheme, savedTheme, type Theme } from "../theme"

interface ProfileContextProps {
    user: UserProfile
    igdb: IgdbStatus | null
    saveUser: (changes: Partial<UserProfile>) => Promise<void>
    /** Troca cor e/ou modo na hora e salva no perfil */
    changeTheme: (changes: Partial<Theme>) => Promise<void>
    setIgdb: (status: IgdbStatus) => void
}

const ProfileContext = createContext<ProfileContextProps | undefined>(undefined)

function initialUser(): UserProfile {
    const { color, mode } = savedTheme()
    return { username: "Player", bio: "", avatar_color: color, theme_mode: mode }
}

export function ProfileProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<UserProfile>(initialUser)
    const [igdb, setIgdb] = useState<IgdbStatus | null>(null)
    const online = useBackendOnline()

    useEffect(() => {
        if (!online) return
        getUserProfile().then(setUser).catch(() => { /* backend offline: mantém o último tema */ })
        getIgdbStatus().then(setIgdb).catch(() => { })
    }, [online])

    useEffect(() => {
        applyTheme({ color: user.avatar_color, mode: user.theme_mode })
    }, [user.avatar_color, user.theme_mode])

    const saveUser = useCallback(async (changes: Partial<UserProfile>) => {
        setUser(await updateUserProfile({ ...user, ...changes }))
    }, [user])

    const changeTheme = useCallback(async ({ color, mode }: Partial<Theme>) => {
        const next: UserProfile = {
            ...user,
            avatar_color: color ?? user.avatar_color,
            theme_mode: mode ?? user.theme_mode,
        }
        setUser(next) // muda na hora, sem esperar o backend
        try {
            await updateUserProfile(next)
        } catch (error) {
            setUser(user)
            throw error
        }
    }, [user])

    return (
        <ProfileContext.Provider value={{ user, igdb, saveUser, changeTheme, setIgdb }}>
            {children}
        </ProfileContext.Provider>
    )
}

export function useProfile() {
    const context = useContext(ProfileContext)
    if (!context) throw new Error("useProfile deve ser usado dentro de um ProfileProvider")
    return context
}
