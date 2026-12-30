/*
  HeroSection — jogo em destaque no topo
  A arte aparece inteira à direita e desfocada no fundo. Usa o banner do IGDB ou, sem ele, a capa.
*/

import type { ReactNode } from "react"
import { Clock, Gamepad2, Info, Layers, Play } from "lucide-react"
import type { Game } from "../types/Games"
import { ART_STYLE } from "../utils/artStyle"
import { platformInfo } from "../utils/platforms"
import { formatDay, formatPlaytime } from "../utils/time"
import BlurredArt from "./BlurredArt"
import FavoriteButton from "./FavoriteButton"

interface HeroSectionProps {
  game: Game | null
  loading: boolean
  stats: { games: number, platforms: number, playtime: number }
  onPlay: (game: Game) => void
  onDetails: (game: Game) => void
}

function HeroSection({ game, loading, stats, onPlay, onDetails }: HeroSectionProps) {

  if (loading) {
    return <div className="mx-6 h-[360px] shrink-0 animate-pulse rounded-3xl bg-card" />
  }

  if (!game) {
    return (
      <div className="surface mx-6 grid h-72 place-items-center rounded-3xl border-dashed">
        <div className="text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
            <Gamepad2 className="size-7" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground">Sua biblioteca está vazia</p>
          <p className="mt-1 text-sm text-foreground-soft">Adicione uma pasta de jogos em Configurações para começar.</p>
        </div>
      </div>
    )
  }

  const platform = platformInfo(game.platform)
  const art = game.banner ?? game.cover

  return (
    <div className="relative mx-6 min-h-[360px] shrink-0 overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-shade/30">

      {/* FUNDO */}
      {art && <BlurredArt src={art} />}
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-art-veil/80 via-art-veil/60 to-art-veil/10" />

      {/* ARTE INTEIRA, sem cortar: as bordas somem no desfoque do fundo */}
      {art && ART_STYLE === "merged" && (
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 items-center justify-end lg:flex">
          {/* o banner encosta na borda; a capa fica solta e some dos dois lados */}
          <img src={art} alt="" className={`max-h-full max-w-full ${game.banner ? "art-fade" : "art-fade-cover mr-[8%]"}`} />
        </div>
      )}
      {art && ART_STYLE === "card" && (
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[44%] items-center justify-center p-8 lg:flex">
          <img src={art} alt="" className="max-h-full max-w-full rounded-2xl shadow-2xl shadow-shade/40 ring-1 ring-art-chip" />
        </div>
      )}

      {/* CONTEÚDO */}
      <div className="relative z-10 flex min-h-[360px] flex-col justify-center gap-4 p-8 lg:max-w-1/2 lg:pr-0">
        <span className="inline-flex w-fit items-center gap-2 rounded-lg bg-art-chip py-1 pr-3 pl-1 text-sm font-semibold text-art-foreground">
          <span className={`grid size-6 place-items-center rounded-md text-primary-foreground ${platform.color}`}><Gamepad2 className="size-3.5" /></span>
          {platform.label}
          {game.last_played && !game.is_playing && <span className="font-normal text-art-soft">Jogado {formatDay(game.last_played)}</span>}
        </span>

        <h1 className="line-clamp-2 font-display text-4xl leading-[1.05] font-bold text-art-foreground xl:text-5xl">
          {game.title}
        </h1>

        {game.summary && (
          <p className="line-clamp-2 max-w-xl text-[15px] leading-relaxed text-art-soft">{game.summary}</p>
        )}

        <div className="mt-1 flex flex-wrap gap-3">
          <button className="btn-primary h-12 rounded-2xl px-7 text-base" onClick={() => onPlay(game)} disabled={game.is_playing}>
            <Play className="size-4 fill-current" /> {game.is_playing ? "Jogando agora" : "Jogar agora"}
          </button>
          <button className="btn-art h-12 rounded-2xl px-6 text-base" onClick={() => onDetails(game)}>
            <Info className="size-[18px]" /> Detalhes
          </button>
          <FavoriteButton onArt game={game} className="btn-art size-12 rounded-2xl px-0" />
        </div>

        {/* ESTATÍSTICAS */}
        <div className="mt-3 flex flex-wrap gap-3">
          <HeroStat icon={<Gamepad2 className="size-5" />} value={stats.games} label={stats.games === 1 ? "Jogo" : "Jogos"} />
          <HeroStat icon={<Layers className="size-5" />} value={stats.platforms} label={stats.platforms === 1 ? "Plataforma" : "Plataformas"} />
          <HeroStat icon={<Clock className="size-5" />} value={formatPlaytime(stats.playtime)} label="Tempo jogado" />
        </div>
      </div>
    </div>
  )
}

function HeroStat({ icon, value, label }: { icon: ReactNode, value: ReactNode, label: string }) {
  return (
    <div className="flex min-w-32 items-center gap-3 rounded-2xl bg-art-veil/60 px-4 py-2.5">
      <span className="text-art-accent">{icon}</span>
      <div>
        <p className="font-display text-xl leading-none font-bold text-art-foreground">{value}</p>
        <p className="mt-0.5 text-xs text-art-soft">{label}</p>
      </div>
    </div>
  )
}

export default HeroSection
