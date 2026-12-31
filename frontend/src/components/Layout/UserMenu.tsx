import { useEffect, useRef, useState, type ReactNode } from "react"
import { ChevronDown, Moon, Settings, Sun, User, Wifi, WifiOff } from "lucide-react"
import Avatar from "../ui/Avatar"
import { useProfile } from "../../context/ProfileContext"
import { useToast } from "../../context/ToastContext"
import { errorMessage } from "../../utils/errors"
import type { PageId } from "../../context/NavigationContext"

interface UserMenuProps {
    onNavigate: (page: PageId) => void
}

function UserMenu({ onNavigate }: UserMenuProps) {
    const { user, igdb, changeTheme } = useProfile()
    const { showError } = useToast()
    const isDark = user.theme_mode === "dark"
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    // fecha ao clicar fora ou apertar Esc
    useEffect(() => {
        if (!open) return
        const onClick = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
        window.addEventListener("mousedown", onClick)
        window.addEventListener("keydown", onKey)
        return () => {
            window.removeEventListener("mousedown", onClick)
            window.removeEventListener("keydown", onKey)
        }
    }, [open])

    const go = (page: PageId) => {
        onNavigate(page)
        setOpen(false)
    }

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen(prev => !prev)}
                aria-expanded={open}
                aria-haspopup="menu"
                className={`flex items-center gap-3 rounded-full border py-1 pr-3 pl-1 transition
                    ${open ? "border-border-strong bg-hover" : "border-transparent hover:bg-hover"}`}
            >
                <Avatar name={user.username} size="sm" />
                <span className="hidden max-w-32 truncate text-sm font-medium text-foreground-soft sm:block">{user.username}</span>
                <ChevronDown className={`size-4 text-muted transition ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    role="menu"
                    className="animate-scale-in absolute top-full right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-border
                        bg-popover p-1.5 shadow-2xl shadow-shade/50"
                >
                    <div className="flex items-center gap-3 px-3 py-3">
                        <Avatar name={user.username} />
                        <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{user.username}</p>
                            <p className="flex items-center gap-1.5 text-xs text-muted">
                                {igdb?.configured
                                    ? <><Wifi className="size-3 text-success" /> IGDB conectado</>
                                    : <><WifiOff className="size-3 text-muted" /> IGDB desconectado</>}
                            </p>
                        </div>
                    </div>

                    <div className="my-1 h-px bg-border" />

                    <MenuItem icon={<User className="size-4" />} label="Meu perfil" onClick={() => go("profile")} />
                    <MenuItem icon={<Settings className="size-4" />} label="Configurações" onClick={() => go("settings")} />
                    <MenuItem
                        icon={isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                        label={isDark ? "Usar modo claro" : "Usar modo escuro"}
                        onClick={() => {
                            changeTheme({ mode: isDark ? "light" : "dark" })
                                .catch(error => showError(errorMessage(error, "Não foi possível salvar o tema.")))
                        }}
                    />
                </div>
            )}
        </div>
    )
}

function MenuItem({ icon, label, onClick }: { icon: ReactNode, label: string, onClick: () => void }) {
    return (
        <button
            role="menuitem"
            onClick={onClick}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground-soft transition hover:bg-hover hover:text-foreground"
        >
            <span className="text-muted">{icon}</span>
            {label}
        </button>
    )
}

export default UserMenu
