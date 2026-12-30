import { useState, useEffect, useMemo } from "react"
import { Gamepad2, History, LayoutGrid, Library as LibraryIcon, Rows3 } from "lucide-react"
import HeroSection from "../components/HeroSection"
import Library from "./Library"
import { useGames } from "../context/GamesContext"
import { useToast } from "../context/ToastContext"
import { useGameActions } from "../hooks/useGameActions"
import GameDetailsModal from "../components/GameDetailModal"
import { platformInfo, PLATFORM_ORDER } from "../utils/platforms"

export interface LibraryView {
    mode: "rows" | "grid"
    platform: string // "all" ou o nome da plataforma
}

interface LibraryPageProps {
    search: string
    view: LibraryView
    onViewChange: (view: LibraryView) => void
}

function LibraryPage({ search, view, onViewChange }: LibraryPageProps) {

    const { showError } = useToast()
    const { play } = useGameActions()
    const { allGames, loading, fetchGames } = useGames()
    const [selectedId, setSelectedId] = useState<number | null>(null)

    const platforms = useMemo(() => {
        const unique = [...new Set(allGames.map(game => game.platform))]
        return unique.sort((a, b) => (PLATFORM_ORDER.indexOf(a) + 1 || 99) - (PLATFORM_ORDER.indexOf(b) + 1 || 99))
    }, [allGames])

    // do mais recente para o mais antigo (datas ISO podem ser comparadas como texto)
    const recentGames = useMemo(
        () => allGames.filter(game => game.last_played).sort((a, b) => b.last_played!.localeCompare(a.last_played!)).slice(0, 12),
        [allGames]
    )

    // jogo em destaque: o último jogado; se nenhum, prioriza quem tem banner, depois capa
    const heroGame = useMemo(
        () => recentGames[0] ?? allGames.find(game => game.banner) ?? allGames.find(game => game.cover) ?? allGames[0] ?? null,
        [allGames, recentGames]
    )

    // Busca os jogos sempre que a página é montada
    useEffect(() => {
        fetchGames().catch(() => showError("Não foi possível carregar os jogos. O backend está rodando?"))
    }, [fetchGames, showError])

    const openDetails = (game: { id: number }) => setSelectedId(game.id)

    const filteredGames = allGames.filter(game =>
        game.title.toLowerCase().includes(search.toLowerCase()))

    const gridGames = view.platform === "all" ? filteredGames : filteredGames.filter(game => game.platform === view.platform)
    const showHero = !search && view.platform === "all"

    return (
        <>
            {showHero && (
                <HeroSection
                    game={heroGame}
                    loading={loading}
                    stats={{
                        games: allGames.length,
                        platforms: platforms.length,
                        playtime: allGames.reduce((total, game) => total + game.playtime_seconds, 0),
                    }}
                    onPlay={play}
                    onDetails={openDetails}
                />
            )}

            {/* BARRA DE VISUALIZAÇÃO / FILTROS */}
            <div className={`flex flex-wrap items-center gap-3 px-6 ${showHero ? "mt-8" : "mt-2"}`}>
                {search && (
                    <h1 className="mr-auto font-display text-3xl font-bold text-foreground">
                        Resultados para <span className="text-accent">"{search}"</span>
                    </h1>
                )}
                {!search && view.platform !== "all" && (
                    <h1 className="mr-auto flex items-center gap-3 font-display text-3xl font-bold text-foreground">
                        <span className={`grid size-9 place-items-center rounded-xl text-primary-foreground ${platformInfo(view.platform).color}`}>
                            <Gamepad2 className="size-5" />
                        </span>
                        {platformInfo(view.platform).label}
                    </h1>
                )}

                {view.mode === "grid" && !search && (
                    <div className="flex flex-wrap gap-2">
                        {["all", ...platforms].map((platform) => (
                            <button
                                key={platform}
                                onClick={() => onViewChange({ ...view, platform })}
                                className={`h-9 rounded-full border px-4 text-xs font-medium transition
                                    ${view.platform === platform
                                        ? "border-border-strong bg-accent-soft text-foreground"
                                        : "border-border bg-hover text-foreground-soft hover:border-border-strong hover:text-foreground"}`}
                            >
                                {platform === "all" ? "Todas" : platformInfo(platform).label}
                            </button>
                        ))}
                    </div>
                )}

                <div className="ml-auto flex rounded-xl border border-border bg-card p-1">
                    {([["rows", Rows3, "Fileiras"], ["grid", LayoutGrid, "Grade"]] as const).map(([mode, Icon, label]) => (
                        <button
                            key={mode}
                            onClick={() => onViewChange({ mode, platform: mode === "rows" ? "all" : view.platform })}
                            className={`flex h-8 items-center gap-2 rounded-lg px-3 text-xs font-medium transition
                                ${view.mode === mode ? "bg-primary text-primary-foreground shadow-md shadow-primary/30" : "text-foreground-soft hover:text-foreground"}`}
                        >
                            <Icon className="size-4" /> {label}
                        </button>
                    ))}
                </div>
            </div>

            {!loading && search && filteredGames.length === 0 && (
                <p className="mt-16 text-center text-muted">Nenhum jogo encontrado para essa busca.</p>
            )}

            {view.mode === "rows"
                ? (
                    <>
                        {!search && (
                            <Library
                                title="Jogados recentemente"
                                icon={<History className="size-6" />}
                                displayViewMode="rows"
                                games={recentGames}
                                loading={false}
                                onOpenDetails={openDetails}
                            />
                        )}
                        <Library
                            title="Todos os jogos"
                            subtitle="Sua coleção completa"
                            icon={<LibraryIcon className="size-6" />}
                            displayViewMode="rows"
                            games={filteredGames}
                            loading={loading}
                            onOpenDetails={openDetails}
                        />
                        {platforms.length > 1 && platforms.map(platform => (
                            <Library
                                key={platform}
                                title={platformInfo(platform).label}
                                displayViewMode="rows"
                                games={filteredGames.filter(game => game.platform === platform)}
                                loading={false}
                                onOpenDetails={openDetails}
                            />
                        ))}
                    </>
                )
                : (
                    <Library
                        title={view.platform === "all" ? "Todos os jogos" : platformInfo(view.platform).label}
                        displayViewMode="grid"
                        games={gridGames}
                        loading={loading}
                        onOpenDetails={openDetails}
                    />
                )
            }

            <GameDetailsModal
                game={allGames.find(game => game.id === selectedId) ?? null}
                onClose={() => setSelectedId(null)}
            />
        </>
    )
}

export default LibraryPage
