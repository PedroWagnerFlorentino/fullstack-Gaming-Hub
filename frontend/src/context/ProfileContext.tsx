import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import type { AvatarColor, IgdbStatus, UserProfile } from "../types/Games"
import { getIgdbStatus, getUserProfile, updateUserProfile } from "../services/gameServices"
import { applyAccent } from "../components/ui/avatarColors"

interface ProfileContextProps {
    user: UserProfile
    igdb: IgdbStatus | null
    saveUser: (profile: UserProfile) => Promise<void>
    refreshIgdb: () => Promise<void>
    setIgdb: (status: IgdbStatus) => void
    /** Pré-visualiza uma cor de destaque (null = volta para a cor salva) */
    previewAccent: (color: AvatarColor | null) => void
}

const DEFAULT_USER: UserProfile = { username: "Player", bio: "", avatar_color: "blue" }

const ProfileContext = createContext<ProfileContextProps | undefined>(undefined)

export function ProfileProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<UserProfile>(DEFAULT_USER)
    const [igdb, setIgdb] = useState<IgdbStatus | null>(null)
    const [preview, setPreview] = useState<AvatarColor | null>(null)

    const refreshIgdb = useCallback(async () => {
        setIgdb(await getIgdbStatus())
    }, [])

    useEffect(() => {
        getUserProfile().then(setUser).catch(() => { /* backend offline: mantém padrão */ })
        getIgdbStatus().then(setIgdb).catch(() => { })
    }, [])

    // a cor do perfil é a cor de destaque do app
    useEffect(() => {
        applyAccent(preview ?? user.avatar_color)
    }, [preview, user.avatar_color])

    const saveUser = useCallback(async (profile: UserProfile) => {
        setUser(await updateUserProfile(profile))
        setPreview(null)
    }, [])

    return (
        <ProfileContext.Provider value={{ user, igdb, saveUser, refreshIgdb, setIgdb, previewAccent: setPreview }}>
            {children}
        </ProfileContext.Provider>
    )
}

export function useProfile() {
    const context = useContext(ProfileContext)
    if (!context) throw new Error("useProfile deve ser usado dentro de um ProfileProvider")
    return context
}
