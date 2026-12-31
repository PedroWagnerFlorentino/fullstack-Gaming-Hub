import type { ReactNode } from "react"
import { ArrowUpDown, ChevronDown, Tag } from "lucide-react"
import { SORT_OPTIONS, type SortKey } from "../utils/gameFilters"

interface GameFiltersProps {
    genre: string
    genres: string[]
    setGenre: (genre: string) => void
    sort: SortKey
    setSort: (sort: SortKey) => void
}

function GameFilters({ genre, genres, setGenre, sort, setSort }: GameFiltersProps) {
    return (
        <div className="flex flex-wrap gap-2">
            {/* sem IGDB os jogos não têm gênero: o filtro nem aparece */}
            {genres.length > 0 && (
                <Select label="Gênero" icon={<Tag className="size-3.5" />} value={genre} onChange={setGenre}>
                    <option value="all" className="bg-popover">Todos os gêneros</option>
                    {genres.map(name => <option key={name} value={name} className="bg-popover">{name}</option>)}
                </Select>
            )}
            <Select label="Ordenar por" icon={<ArrowUpDown className="size-3.5" />} value={sort} onChange={value => setSort(value as SortKey)}>
                {SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value} className="bg-popover">{label}</option>)}
            </Select>
        </div>
    )
}

function Select({ label, icon, value, onChange, children }: {
    label: string, icon: ReactNode, value: string, onChange: (value: string) => void, children: ReactNode
}) {
    return (
        <div className="relative text-foreground-soft">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent">{icon}</span>
            <select
                aria-label={label}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="h-10 max-w-60 cursor-pointer appearance-none truncate rounded-xl border border-border bg-card pr-9 pl-9 text-xs font-medium
                    transition hover:border-border-strong hover:text-foreground"
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-muted" />
        </div>
    )
}

export default GameFilters
