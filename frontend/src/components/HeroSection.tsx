/*
  HeroSection — jogo em destaque no topo
  Usa o banner (artwork do IGDB) como fundo. Sem banner, usa a capa desfocada.
*/

import type { ReactNode } from "react"
import { Gamepad2, Info, Layers, Play, Sparkles } from "lucide-react"
import type { Game } from "../types/Games"
import { platformInfo } from "../utils/platforms"

interface HeroSectionProps {
  game: Game | null
  loading: boolean
  stats: { games: number, platforms: number, withMetadata: number }
  onPlay: (game: Game) => void
  onDetails: (game: Game) => void
}

function HeroSection({ game, loading, stats, onPlay, onDetails }: HeroSectionProps) {

  if (loading) {
    return <div className="mx-6 h-[380px] shrink-0 animate-pulse rounded-3xl bg-base-800/50" />
  }

  if (!game) {
    return (
      <div className="surface mx-6 grid h-72 place-items-center rounded-3xl border-dashed">
        <div className="text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-accent-500/20 text-accent-300">
            <Gamepad2 className="size-7" />
          </div>
          <p className="font-display text-2xl font-bold text-white">Sua biblioteca está vazia</p>
          <p className="mt-1 text-sm text-slate-300">Adicione uma pasta de jogos em Configurações para começar.</p>
        </div>
      </div>
    )
  }

  const platform = platformInfo(game.platform)

  return (
    <div className="relative mx-6 min-h-[380px] shrink-0 overflow-hidden rounded-3xl border border-white/10 bg-base-800 shadow-2xl shadow-black/30">

      {/* FUNDO */}
      {game.banner ? (
        <img src={game.banner} alt="" aria-hidden className="absolute inset-0 size-full object-cover object-[center_30%]" />
      ) : game.cover && (
        <>
          <img src={game.cover} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-2xl saturate-150" />
          <img src={game.cover} alt="" aria-hidden
            className="absolute top-1/2 right-12 hidden h-[78%] -translate-y-1/2 rotate-2 rounded-2xl shadow-2xl shadow-black/50 ring-1 ring-white/15 lg:block" />
        </>
      )}
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-base-950/95 via-base-950/60 to-transparent" />
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-base-950/80 via-transparent to-transparent" />

      {/* CONTEÚDO */}
      <div className="relative z-10 flex min-h-[380px] max-w-3xl flex-col justify-center gap-4 p-10">
        <span className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/15 bg-white/10 py-1 pr-3 pl-1 text-sm font-semibold text-white backdrop-blur-md">
          <span className={`grid size-6 place-items-center rounded-md ${platform.color}`}><Gamepad2 className="size-3.5" /></span>
          {platform.label}
        </span>

        <h1 className="line-clamp-2 font-display text-4xl leading-[1.05] font-bold text-white drop-shadow-lg xl:text-[52px]">
          {game.title}
        </h1>

        {game.summary && (
          <p className="line-clamp-2 max-w-xl text-[15px] leading-relaxed text-slate-200/90">{game.summary}</p>
        )}

        <div className="mt-1 flex flex-wrap gap-3">
          <button className="btn-primary h-12 rounded-2xl px-7 text-base" onClick={() => onPlay(game)}>
            <Play className="size-4 fill-current" /> Jogar agora
          </button>
          <button className="btn-ghost h-12 rounded-2xl px-6 text-base" onClick={() => onDetails(game)}>
            <Info className="size-[18px]" /> Detalhes
          </button>
        </div>

        {/* ESTATÍSTICAS */}
        <div className="mt-3 flex flex-wrap gap-3">
          <HeroStat icon={<Gamepad2 className="size-5" />} value={stats.games} label={stats.games === 1 ? "Jogo" : "Jogos"} />
          <HeroStat icon={<Layers className="size-5" />} value={stats.platforms} label={stats.platforms === 1 ? "Plataforma" : "Plataformas"} />
          <HeroStat icon={<Sparkles className="size-5" />} value={stats.withMetadata} label="Com metadados" />
        </div>
      </div>
    </div>
  )
}

function HeroStat({ icon, value, label }: { icon: ReactNode, value: number, label: string }) {
  return (
    <div className="flex min-w-36 items-center gap-3 rounded-2xl border border-white/10 bg-base-950/40 px-4 py-2.5 backdrop-blur-md">
      <span className="text-accent-300">{icon}</span>
      <div>
        <p className="font-display text-xl leading-none font-bold text-white">{value}</p>
        <p className="mt-0.5 text-xs text-slate-300">{label}</p>
      </div>
    </div>
  )
}

export default HeroSection
