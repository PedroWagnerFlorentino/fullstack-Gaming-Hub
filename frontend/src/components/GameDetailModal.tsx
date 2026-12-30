import { createPortal } from "react-dom"
import { useEffect, useState } from "react"
import { ChevronDown, FolderOpen, Gamepad2, Loader2, Play, PlayCircle, VideoOff, X } from "lucide-react"
import type { Game } from "../types/Games"
import { getTrailer } from "../services/gameServices"
import { platformInfo } from "../utils/platforms"

type TrailerStatus = "loading" | "ready" | "none" | "error"
interface GameDetailsModalProps {
    game: Game | null
    onClose: () => void
    onPlay: (game: Game) => void
}

function GameDetailsModal({ game, onClose, onPlay }: GameDetailsModalProps) {

    const [videoId, setVideoId] = useState<string | null>(null)
    const [trailerStatus, setTrailerStatus] = useState<TrailerStatus>("loading")
    const [expanded, setExpanded] = useState(false)
    const isLongSummary = (game?.summary?.length ?? 0) > 300

    useEffect(() => {
        if (!game) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [game, onClose])

    useEffect(() => {
        if (!game) return;
        setExpanded(false)
        setVideoId(null)
        setTrailerStatus("loading")
        let canceled = false;
        getTrailer(game.id)
            .then((id) => {
                if (canceled) return;
                setVideoId(id)
                setTrailerStatus(id ? "ready" : "none")
            })
            .catch(() => {
                if (!canceled) setTrailerStatus("error")
            })
        return () => { canceled = true }
    }, [game?.id])

    if (!game) return null;

    const genres = game.genres?.split(",").map(g => g.trim()).filter(Boolean) ?? []
    const platform = platformInfo(game.platform)
    const background = game.banner ?? game.cover

    return createPortal(
        <div
            onClick={onClose}
            className="animate-fade-in fixed inset-0 z-50 grid place-items-center bg-art-veil/70 p-6 backdrop-blur-md"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={game.title}
                className="animate-scale-in relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-border-strong
                    bg-popover shadow-2xl shadow-shade/50 backdrop-blur-2xl"
            >
                {/* arte do jogo no fundo, à direita */}
                {background && (
                    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-3/4 [mask-image:linear-gradient(to_right,transparent,black_45%)]">
                        <img
                            src={background}
                            alt=""
                            className={`size-full object-cover ${game.banner ? "opacity-45" : "scale-110 opacity-30 blur-2xl saturate-150"}`}
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-popover via-popover/60 to-popover/10" />
                    </div>
                )}

                <button
                    onClick={onClose}
                    aria-label="Fechar"
                    className="absolute top-5 right-5 z-20 grid size-10 place-items-center rounded-full bg-art-veil/60 text-art-foreground backdrop-blur transition hover:bg-art-veil/90"
                >
                    <X className="size-5" />
                </button>

                <div className="relative z-10 grid gap-8 overflow-y-auto p-8 md:grid-cols-[280px_1fr] lg:p-10">

                    {/* ── COLUNA ESQUERDA: capa + ações ── */}
                    <div className="flex flex-col gap-4">
                        <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-card shadow-2xl shadow-shade/50 ring-1 ring-border">
                            {game.cover
                                ? <img src={game.cover} alt={`Capa de ${game.title}`} className="size-full object-cover" />
                                : <div className="grid size-full place-items-center"><Gamepad2 className="size-14 text-muted" /></div>}
                        </div>

                        <button className="btn-primary h-13 w-full rounded-2xl text-base" onClick={() => onPlay(game)}>
                            <Play className="size-5 fill-current" /> Jogar agora
                        </button>

                        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-inset p-3 text-xs text-foreground-soft">
                            <FolderOpen className="mt-0.5 size-4 shrink-0 text-accent" />
                            <span className="break-all">{game.rom_path}</span>
                        </div>
                    </div>

                    {/* ── COLUNA DIREITA: info + trailer ── */}
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 pr-12">
                            <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-hover py-1 pr-3 pl-1 text-sm font-semibold text-foreground backdrop-blur">
                                <span className={`grid size-6 place-items-center rounded-md text-primary-foreground ${platform.color}`}><Gamepad2 className="size-3.5" /></span>
                                {platform.label}
                            </span>
                            {genres.map(g => (
                                <span key={g} className="rounded-full border border-border-strong bg-accent-soft px-3 py-1 text-xs font-medium text-foreground-soft">{g}</span>
                            ))}
                        </div>

                        <h1 className="mt-4 pr-12 font-display text-4xl leading-tight font-bold text-foreground lg:text-5xl">{game.title}</h1>
                        <span className="mt-3 block h-1 w-20 rounded-full bg-linear-to-r from-primary to-primary-end" />

                        {game.summary && (
                            <div className="mt-5 max-w-3xl">
                                <p className={`text-[15px] leading-relaxed text-foreground-soft ${expanded ? "" : "line-clamp-4"}`}>
                                    {game.summary}
                                </p>
                                {isLongSummary && (
                                    <button
                                        className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:text-accent"
                                        onClick={() => setExpanded(prev => !prev)}
                                    >
                                        {expanded ? "Ler menos" : "Ler mais"}
                                        <ChevronDown className={`size-4 transition ${expanded ? "rotate-180" : ""}`} />
                                    </button>
                                )}
                            </div>
                        )}

                        <h3 className="mt-8 mb-3 flex items-center gap-2 font-display text-xl font-bold text-foreground">
                            <PlayCircle className="size-5 text-accent" /> Trailer do jogo
                        </h3>
                        <div className="grid aspect-video w-full place-items-center overflow-hidden rounded-2xl border border-border bg-inset shadow-xl shadow-shade/30">
                            {trailerStatus === "loading" && (
                                <span className="flex items-center gap-2 text-sm text-foreground-soft">
                                    <Loader2 className="size-4 animate-spin" /> Carregando trailer...
                                </span>
                            )}
                            {(trailerStatus === "none" || trailerStatus === "error") && (
                                <span className="flex flex-col items-center gap-2 text-sm text-muted">
                                    <VideoOff className="size-6" />
                                    {trailerStatus === "none" ? "Trailer indisponível para este jogo." : "Não foi possível carregar o trailer."}
                                </span>
                            )}
                            {trailerStatus === "ready" && videoId && (
                                <iframe
                                    className="size-full"
                                    src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                                    title={`Trailer de ${game.title}`}
                                    allow="encrypted-media; picture-in-picture; fullscreen"
                                    allowFullScreen
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    )
}

export default GameDetailsModal
