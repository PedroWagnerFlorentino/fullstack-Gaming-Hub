import { useRef, type MouseEvent as ReactMouseEvent, type ReactNode } from "react"
import GameCard from "../components/GameCard"
import type { Game } from "../types/Games"

interface LibraryProps {
  loading: boolean
  games: Game[]
  displayViewMode: "rows" | "grid"
  title?: string
  subtitle?: string
  icon?: ReactNode
  onOpenDetails: (game: Game) => void
}

function Library({ games, displayViewMode, title, subtitle, icon, loading, onOpenDetails }: LibraryProps) {
  // evita abrir o modal quando o usuário estava arrastando a fileira
  const dragged = useRef(false)

  if (!loading && games.length === 0) return null

  const isRows = displayViewMode === "rows"

  // drag-to-scroll na fileira horizontal
  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const startX = e.pageX
    const startScroll = el.scrollLeft
    dragged.current = false

    const onMove = (ev: MouseEvent) => {
      const delta = ev.pageX - startX
      if (Math.abs(delta) > 5) dragged.current = true
      el.scrollLeft = startScroll - delta * 1.2
    }
    const onUp = () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  const open = (game: Game) => {
    if (dragged.current) return
    onOpenDetails(game)
  }

  return (
    <section className="mt-8 px-6">

      {/* CABEÇALHO DA SEÇÃO */}
      <div className="mb-4 flex items-center gap-3">
        <span className="h-9 w-1 rounded-full bg-linear-to-b from-accent-300 to-accent-600" />
        {icon && <span className="text-accent-300">{icon}</span>}
        <div>
          <h2 className="font-display text-[22px] leading-tight font-bold text-white">{title}</h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
        {!loading && (
          <span className="ml-1 self-start rounded-full bg-white/[0.07] px-2.5 py-0.5 text-xs font-medium text-slate-300">{games.length}</span>
        )}
      </div>

      {/* LOADING */}
      {loading && (
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] w-48 shrink-0 animate-pulse rounded-2xl bg-base-800/60" />
          ))}
        </div>
      )}

      {/* CARDS */}
      {!loading && (
        <div
          className={isRows
            ? "-mx-6 flex cursor-grab gap-5 overflow-x-auto px-6 pt-2 pb-4 select-none active:cursor-grabbing [scrollbar-width:thin]"
            : "grid grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-5 pt-2"}
          onMouseDown={isRows ? handleMouseDown : undefined}
        >
          {games.map(game => (
            <GameCard
              key={game.id}
              title={game.title}
              cover={game.cover}
              platform={game.platform}
              variant={isRows ? "row" : "grid"}
              onOpenDetails={() => open(game)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default Library
