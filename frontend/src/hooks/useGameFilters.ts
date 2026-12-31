import { useMemo, useState } from "react"
import type { Game } from "../types/Games"
import { gameGenres, SORT_OPTIONS, sortGames, type SortKey } from "../utils/gameFilters"

const SORT_STORAGE = "gaming-hub-sort"

function savedSort(): SortKey {
    const saved = localStorage.getItem(SORT_STORAGE)
    return SORT_OPTIONS.find(option => option.value === saved)?.value ?? "title"
}

/** Gênero e ordenação de uma lista. `filters` vai direto para o componente GameFilters. */
export function useGameFilters(games: Game[]) {
    const [chosenGenre, setGenre] = useState("all")
    const [sort, setSortState] = useState<SortKey>(savedSort)

    const genres = useMemo(() => [...new Set(games.flatMap(gameGenres))].sort((a, b) => a.localeCompare(b)), [games])

    // o gênero pode sumir da lista (outra plataforma, jogo removido): volta a mostrar todos
    const genre = genres.includes(chosenGenre) ? chosenGenre : "all"

    const visible = useMemo(
        () => sortGames(genre === "all" ? games : games.filter(game => gameGenres(game).includes(genre)), sort),
        [games, genre, sort]
    )

    const setSort = (value: SortKey) => {
        localStorage.setItem(SORT_STORAGE, value)
        setSortState(value)
    }

    return { visible, filters: { genre, genres, setGenre, sort, setSort } }
}
