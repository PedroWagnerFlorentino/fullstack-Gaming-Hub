import { Gamepad2, Info } from "lucide-react"
import { platformInfo } from "../utils/platforms"

interface GameCardProps {
  title: string
  cover: string | null
  platform?: string
  variant?: "row" | "grid"
  onOpenDetails: () => void
}

function GameCard({ title, cover, platform, variant = "row", onOpenDetails }: GameCardProps) {
  return (
    <button
      onClick={onOpenDetails}
      className={`group flex flex-col text-left outline-none ${variant === "row" ? "w-48 shrink-0" : "w-full"}`}
    >
      {/* CAPA */}
      <div
        className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-card shadow-lg shadow-shade/20 ring-1 ring-border transition duration-300
          group-hover:-translate-y-1.5 group-hover:shadow-xl group-hover:shadow-primary/30 group-hover:ring-2 group-hover:ring-ring
          group-focus-visible:ring-2 group-focus-visible:ring-ring"
      >
        {cover ? (
          <img src={cover} alt={`Capa de ${title}`} draggable={false} loading="lazy"
            className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid size-full place-items-center bg-accent-soft">
            <Gamepad2 className="size-10 text-muted" />
          </div>
        )}

        {platform && (
          <span className="absolute top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-art-veil/75 px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-art-foreground backdrop-blur-sm">
            {platformInfo(platform).label}
          </span>
        )}

        {/* overlay com botão play no hover */}
        <div className="absolute inset-0 flex items-end justify-center bg-linear-to-t from-art-veil/85 via-transparent to-transparent pb-4 opacity-0 transition duration-300 group-hover:opacity-100">
          <span className="flex translate-y-2 items-center gap-2 rounded-xl bg-linear-to-r from-primary to-primary-end px-4 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/40 transition duration-300 group-hover:translate-y-0">
            <Info className="size-3.5" /> Ver detalhes
          </span>
        </div>
      </div>

      {/* INFO */}
      <p className="mt-3 line-clamp-1 text-sm font-semibold text-foreground transition group-hover:text-foreground">{title}</p>
    </button>
  )
}

export default GameCard
