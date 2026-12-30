import { useEffect, useRef, useState, type ReactNode } from "react"
import { ChevronDown, Settings, User, Wifi, WifiOff } from "lucide-react"
import Avatar from "../ui/Avatar"
import { useProfile } from "../../context/ProfileContext"
import type { PageId } from "../../App"

interface UserMenuProps {
    onNavigate: (page: PageId) => void
}

function UserMenu({ onNavigate }: UserMenuProps) {
    const { user, igdb } = useProfile()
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
                    ${open ? "border-accent-500/40 bg-white/[0.07]" : "border-transparent hover:bg-white/[0.05]"}`}
            >
                <Avatar name={user.username} color={user.avatar_color} size="sm" />
                <span className="hidden max-w-32 truncate text-sm font-medium text-slate-200 sm:block">{user.username}</span>
                <ChevronDown className={`size-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    role="menu"
                    className="animate-scale-in absolute top-full right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-white/[0.08]
                        bg-base-800/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
                >
                    <div className="flex items-center gap-3 px-3 py-3">
                        <Avatar name={user.username} color={user.avatar_color} />
                        <div className="min-w-0">
                            <p className="truncate font-semibold text-white">{user.username}</p>
                            <p className="flex items-center gap-1.5 text-xs text-slate-400">
                                {igdb?.configured
                                    ? <><Wifi className="size-3 text-emerald-400" /> IGDB conectado</>
                                    : <><WifiOff className="size-3 text-slate-500" /> IGDB desconectado</>}
                            </p>
                        </div>
                    </div>

                    <div className="my-1 h-px bg-white/[0.06]" />

                    <MenuItem icon={<User className="size-4" />} label="Meu perfil" onClick={() => go("profile")} />
                    <MenuItem icon={<Settings className="size-4" />} label="Configurações" onClick={() => go("settings")} />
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
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
        >
            <span className="text-slate-400">{icon}</span>
            {label}
        </button>
    )
}

export default UserMenu
