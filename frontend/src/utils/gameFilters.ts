import type { Game } from "../types/Games"
import { platformInfo } from "./platforms"

export type SortKey = "title" | "playtime" | "added"

export const SORT_OPTIONS: { value: SortKey, label: string }[] = [
    { value: "title", label: "A-Z" },
    { value: "playtime", label: "Mais jogados" },
    { value: "added", label: "Adicionados recentemente" },
]

/** "Pokémon" → "pokemon": ignora acento e maiúscula na comparação */
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export const gameGenres = (game: Game) => game.genres?.split(",").map(genre => genre.trim()).filter(Boolean) ?? []

/** Todas as palavras precisam aparecer no nome, na plataforma ou nos gêneros (ex.: "mario switch") */
export function searchGames(games: Game[], search: string) {
    const words = normalize(search).split(/\s+/).filter(Boolean)
    return games.filter(game => {
        const text = normalize([game.title, platformInfo(game.platform).label, game.genres ?? ""].join(" "))
        return words.every(word => text.includes(word))
    })
}

const byTitle = (a: Game, b: Game) => a.title.localeCompare(b.title, "pt-BR", { numeric: true })

const COMPARE: Record<SortKey, (a: Game, b: Game) => number> = {
    title: byTitle,
    playtime: (a, b) => b.playtime_seconds - a.playtime_seconds || byTitle(a, b),
    added: (a, b) => b.id - a.id, // o id cresce a cada jogo cadastrado
}

export const sortGames = (games: Game[], sort: SortKey) => [...games].sort(COMPARE[sort])
