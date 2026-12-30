import { useState } from "react"
import { Gamepad2, Info } from "lucide-react"
import type { Game } from "../types/Games"
import { platformInfo } from "../utils/platforms"
import { formatPlaytime } from "../utils/time"
import FavoriteButton from "./FavoriteButton"

interface GameCardProps {
  game: Game
  variant?: "row" | "grid"
  onOpenDetails: () => void
}

function GameCard({ game, variant = "row", onOpenDetails }: GameCardProps) {
  const [brokenCover, setBrokenCover] = useState<string | null>(null)
  const hasCover = game.cover && game.cover !== brokenCover

  return (
    <div className={`group relative ${variant === "row" ? "w-48 shrink-0" : "w-full"}`}>
      <button onClick={onOpenDetails} className="flex w-full flex-col text-left outline-none">
        {/* CAPA */}
        <div
          className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-card shadow-lg shadow-shade/20 ring-1 ring-border transition duration-300
            group-hover:-translate-y-1.5 group-hover:shadow-xl group-hover:shadow-primary/30 group-hover:ring-2 group-hover:ring-ring
            group-focus-within:ring-2 group-focus-within:ring-ring"
        >
          {hasCover ? (
            <img src={game.cover!} alt={`Capa de ${game.title}`} draggable={false} loading="lazy" decoding="async"
              onError={() => setBrokenCover(game.cover)}
              className="size-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-3 bg-accent-soft p-4 text-center">
              <Gamepad2 className="size-9 text-accent" />
              <span className="line-clamp-4 font-display text-lg leading-tight font-bold text-foreground">{game.title}</span>
            </div>
          )}

          <span className="absolute top-2.5 left-2.5 rounded-full bg-art-veil/85 px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-art-foreground">
            {platformInfo(game.platform).label}
          </span>

          {/* aparece ao passar o mouse */}
          <div className="absolute inset-0 flex items-end justify-center bg-linear-to-t from-art-veil/85 via-transparent to-transparent pb-4 opacity-0 transition duration-300 group-hover:opacity-100">
            <span className="flex translate-y-2 items-center gap-2 rounded-xl bg-linear-to-r from-primary to-primary-end px-4 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/40 transition duration-300 group-hover:translate-y-0">
              <Info className="size-3.5" /> Ver detalhes
            </span>
          </div>
        </div>

        {/* INFO */}
        <p className="mt-3 line-clamp-1 text-sm font-semibold text-foreground">{game.title}</p>
        {game.is_playing
          ? <p className="mt-0.5 text-xs font-medium text-success">Jogando agora</p>
          : game.playtime_seconds > 0 && <p className="mt-0.5 text-xs text-muted">{formatPlaytime(game.playtime_seconds)}</p>}
      </button>

      <FavoriteButton
        onArt
        game={game}
        className={`absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-art-veil/85 text-art-foreground transition duration-300
          group-hover:-translate-y-1.5 group-hover:opacity-100 hover:text-art-accent focus-visible:opacity-100 ${game.is_favorite ? "" : "opacity-0"}`}
      />
    </div>
  )
}

export default GameCard
