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
        className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-base-800 shadow-lg shadow-black/20 ring-1 ring-white/10 transition duration-300
          group-hover:-translate-y-1.5 group-hover:shadow-xl group-hover:shadow-accent-500/30 group-hover:ring-2 group-hover:ring-accent-400
          group-focus-visible:ring-2 group-focus-visible:ring-accent-400"
      >
        {cover ? (
          <img src={cover} alt={`Capa de ${title}`} draggable={false} loading="lazy"
            className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid size-full place-items-center bg-linear-to-br from-base-700 to-base-800">
            <Gamepad2 className="size-10 text-slate-500" />
          </div>
        )}

        {platform && (
          <span className="absolute top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-base-950/70 px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-white backdrop-blur-sm">
            {platformInfo(platform).label}
          </span>
        )}

        {/* overlay com botão play no hover */}
        <div className="absolute inset-0 flex items-end justify-center bg-linear-to-t from-base-950/85 via-transparent to-transparent pb-4 opacity-0 transition duration-300 group-hover:opacity-100">
          <span className="flex translate-y-2 items-center gap-2 rounded-xl bg-linear-to-r from-accent-600 to-accent-400 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-accent-500/40 transition duration-300 group-hover:translate-y-0">
            <Info className="size-3.5" /> Ver detalhes
          </span>
        </div>
      </div>

      {/* INFO */}
      <p className="mt-3 line-clamp-1 text-sm font-semibold text-slate-100 transition group-hover:text-white">{title}</p>
    </button>
  )
}

export default GameCard
