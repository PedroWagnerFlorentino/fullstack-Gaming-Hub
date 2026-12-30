/*
  Sidebar — navegação lateral retrátil
  collapsed=true  → só ícones (80px)
  collapsed=false → ícones + labels (248px)
*/

import { useMemo, useState, type ReactNode } from "react"
import { ChevronsLeft, ChevronsRight, Gamepad2, Library, Settings, Star, User } from "lucide-react"
import { useGames } from "../../context/GamesContext"
import { platformInfo, PLATFORM_ORDER } from "../../utils/platforms"
import type { PageId } from "../../App"

interface NavItem {
  icon: ReactNode
  label: string
  id: PageId
  soon?: boolean
}

const NAV_MAIN: NavItem[] = [
  { icon: <Library className="size-5" />, label: "Biblioteca", id: "library" },
  { icon: <Star className="size-5" />, label: "Favoritos", id: "favorites", soon: true },
]

const NAV_BOTTOM: NavItem[] = [
  { icon: <User className="size-5" />, label: "Perfil", id: "profile" },
  { icon: <Settings className="size-5" />, label: "Configurações", id: "settings" },
]

interface SidebarProps {
  activePage: PageId
  activePlatform: string | null
  onNavigate: (id: PageId) => void
  onOpenPlatform: (platform: string) => void
}

function Sidebar({ activePage, activePlatform, onNavigate, onOpenPlatform }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const { allGames } = useGames()

  // plataformas presentes na biblioteca, na ordem padrão
  const platforms = useMemo(() => {
    const counts = new Map<string, number>()
    allGames.forEach(g => counts.set(g.platform, (counts.get(g.platform) ?? 0) + 1))
    return [...counts.entries()].sort(
      (a, b) => (PLATFORM_ORDER.indexOf(a[0]) + 1 || 99) - (PLATFORM_ORDER.indexOf(b[0]) + 1 || 99)
    )
  }, [allGames])

  const itemClass = (active: boolean) =>
    `group relative flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition
    ${active
      ? "bg-linear-to-r from-accent-600 to-accent-500 text-white shadow-lg shadow-accent-600/30 ring-1 ring-white/15 ring-inset"
      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"}
    disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`

  const fade = `truncate whitespace-nowrap transition-opacity duration-200 ${collapsed ? "opacity-0" : "opacity-100"}`

  const renderItem = (item: NavItem) => {
    const active = activePage === item.id && (item.id !== "library" || activePlatform === "all")
    return (
      <button
        key={item.id}
        onClick={() => !item.soon && onNavigate(item.id)}
        disabled={item.soon}
        title={collapsed ? item.label : undefined}
        className={itemClass(active)}
      >
        <span className="grid size-6 shrink-0 place-items-center">{item.icon}</span>
        <span className={fade}>{item.label}</span>

        {!collapsed && item.id === "library" && (
          <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold
            ${active ? "bg-white/25 text-white" : "bg-accent-500/20 text-accent-200"}`}>
            {allGames.length}
          </span>
        )}
        {!collapsed && item.soon && (
          <span className="ml-auto rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-slate-400">em breve</span>
        )}
      </button>
    )
  }

  return (
    <aside
      className={`relative z-20 flex shrink-0 flex-col border-r border-white/[0.08] bg-base-900/55 px-4 pt-5 pb-4 backdrop-blur-xl
        transition-[width] duration-300 ease-out ${collapsed ? "w-20" : "w-62"}`}
    >
      {/* LOGO */}
      <button onClick={() => onNavigate("library")} className="mb-7 flex items-center gap-3 px-1.5">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-accent-400 to-accent-600 shadow-lg shadow-accent-500/40">
          <Gamepad2 className="size-[22px] text-white" strokeWidth={2.2} />
        </div>
        <span className={`font-display text-[22px] font-bold tracking-wide text-white ${fade}`}>Gaming Hub</span>
      </button>

      <span className={`label mb-2 px-3 ${fade}`}>Menu</span>
      <nav className="flex flex-col gap-1">{NAV_MAIN.map(renderItem)}</nav>

      {platforms.length > 0 && (
        <>
          <div className="my-5 h-px bg-white/[0.08]" />
          <span className={`label mb-2 px-3 ${fade}`}>Plataformas</span>
          <nav className="flex flex-col gap-1 overflow-y-auto">
            {platforms.map(([platform, count]) => {
              const info = platformInfo(platform)
              const active = activePage === "library" && activePlatform === platform
              return (
                <button
                  key={platform}
                  onClick={() => onOpenPlatform(platform)}
                  title={collapsed ? info.label : undefined}
                  className={itemClass(active)}
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-md text-white shadow-sm ${info.color}`}>
                    <Gamepad2 className="size-3.5" />
                  </span>
                  <span className={fade}>{info.label}</span>
                  {!collapsed && <span className={`ml-auto text-xs ${active ? "text-white/80" : "text-slate-500"}`}>{count}</span>}
                </button>
              )
            })}
          </nav>
        </>
      )}

      <div className="flex-1" />

      <nav className="flex flex-col gap-1 border-t border-white/[0.08] pt-4">{NAV_BOTTOM.map(renderItem)}</nav>

      <button
        onClick={() => setCollapsed(prev => !prev)}
        title={collapsed ? "Expandir" : "Recolher"}
        className="mt-1 flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
      >
        <span className="grid size-6 shrink-0 place-items-center">
          {collapsed ? <ChevronsRight className="size-5" /> : <ChevronsLeft className="size-5" />}
        </span>
        <span className={fade}>Recolher</span>
      </button>
    </aside>
  )
}

export default Sidebar
