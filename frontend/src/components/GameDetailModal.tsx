import { createPortal } from "react-dom"
import { useEffect, useState } from "react"
import { ChevronDown, FolderOpen, Gamepad2, Loader2, Play, PlayCircle, Trash2, VideoOff, X } from "lucide-react"
import type { Game } from "../types/Games"
import { getTrailer } from "../services/gameServices"
import { useGameActions } from "../hooks/useGameActions"
import BlurredArt from "./BlurredArt"
import FavoriteButton from "./FavoriteButton"
import PlatformPicker from "./PlatformPicker"
import PlayHistory from "./PlayHistory"
import RemoveGameDialog from "./RemoveGameDialog"
import { ART_STYLE } from "../utils/artStyle"
import { gameGenres } from "../utils/gameFilters"

type TrailerStatus = "loading" | "ready" | "none" | "error"
interface GameDetailsModalProps {
    game: Game | null
    onClose: () => void
}

function GameDetailsModal({ game, onClose }: GameDetailsModalProps) {

    const { play } = useGameActions()
    const [playingTrailer, setPlayingTrailer] = useState(false)
    const [confirmingRemove, setConfirmingRemove] = useState(false)

    const [videoId, setVideoId] = useState<string | null>(null)
    const [trailerStatus, setTrailerStatus] = useState<TrailerStatus>("loading")
    const [expanded, setExpanded] = useState(false)
    const isLongSummary = (game?.summary?.length ?? 0) > 300

    useEffect(() => {
        if (!game || confirmingRemove) return; // com a confirmação aberta, o Esc é dela
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [game, onClose, confirmingRemove])

    useEffect(() => {
        if (!game) return;
        setExpanded(false)
        setVideoId(null)
        setPlayingTrailer(false)
        setConfirmingRemove(false)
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

    const genres = gameGenres(game)
    const background = game.banner ?? game.cover

    return createPortal(
        <div
            onClick={onClose}
            className="animate-fade-in fixed inset-0 z-50 grid place-items-center bg-art-veil/85 p-6"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={game.title}
                className="animate-scale-in relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-border-strong
                    bg-popover shadow-2xl shadow-shade/50"
            >
                {background && <BlurredArt src={background} className="opacity-30" />}
                {/* banner bem apagado no canto de cima, à direita */}
                {game.banner && ART_STYLE === "merged" && (
                    <img
                        src={game.banner}
                        alt=""
                        aria-hidden
                        className="art-fade-corner pointer-events-none absolute top-0 right-0 h-3/5 w-3/4 object-cover object-top opacity-40"
                    />
                )}

                <button
                    onClick={onClose}
                    aria-label="Fechar"
                    className="absolute top-5 right-5 z-20 grid size-10 place-items-center rounded-full bg-art-veil/60 text-art-foreground transition hover:bg-art-veil/90"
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

                        <div className="flex gap-3">
                            <button
                                className="btn-primary h-13 flex-1 rounded-2xl text-base"
                                onClick={() => { play(game); onClose() }}
                                disabled={game.is_playing}
                            >
                                <Play className="size-5 fill-current" /> {game.is_playing ? "Jogando agora" : "Jogar agora"}
                            </button>
                            <FavoriteButton game={game} className="btn-ghost size-13 shrink-0 rounded-2xl px-0" />
                        </div>

                        <PlayHistory key={game.id} game={game} />

                        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-inset p-3 text-xs text-foreground-soft">
                            <FolderOpen className="mt-0.5 size-4 shrink-0 text-accent" />
                            <span className="break-all">{game.rom_path}</span>
                        </div>

                        <button
                            onClick={() => setConfirmingRemove(true)}
                            disabled={game.is_playing}
                            className="inline-flex items-center gap-2 self-start px-1 text-xs text-muted transition hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Trash2 className="size-3.5" /> Remover da biblioteca
                        </button>
                    </div>

                    {/* ── COLUNA DIREITA: info + trailer ── */}
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 pr-12">
                            <PlatformPicker game={game} />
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
                            {/* o player do YouTube é pesado: só carrega depois do clique */}
                            {trailerStatus === "ready" && videoId && !playingTrailer && (
                                <button
                                    onClick={() => setPlayingTrailer(true)}
                                    aria-label={`Assistir ao trailer de ${game.title}`}
                                    className="group relative size-full"
                                >
                                    <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" className="size-full object-cover" />
                                    <span className="absolute inset-0 grid place-items-center bg-art-veil/30 transition group-hover:bg-art-veil/10">
                                        <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl transition group-hover:scale-110">
                                            <Play className="size-7 fill-current" />
                                        </span>
                                    </span>
                                </button>
                            )}
                            {trailerStatus === "ready" && videoId && playingTrailer && (
                                <iframe
                                    className="size-full"
                                    src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
                                    title={`Trailer de ${game.title}`}
                                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                    allowFullScreen
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {confirmingRemove && (
                <RemoveGameDialog game={game} onCancel={() => setConfirmingRemove(false)} onRemoved={onClose} />
            )}
        </div>,
        document.body
    )
}

export default GameDetailsModal
