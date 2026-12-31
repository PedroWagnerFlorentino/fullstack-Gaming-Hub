import { Search, X } from "lucide-react"
import UserMenu from "./UserMenu"
import type { PageId } from "../../context/NavigationContext"

interface TopbarProps {
  search: string
  setSearch: (value: string) => void
  onNavigate: (page: PageId) => void
}

function Topbar({ search, setSearch, onNavigate }: TopbarProps) {
  return (
    <header className="relative z-30 flex h-[72px] shrink-0 items-center gap-6 px-6">

      {/* BUSCA */}
      <div className="group relative w-full max-w-md">
        <Search className="pointer-events-none absolute z-10 top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted transition group-focus-within:text-accent" />
        <input
          type="text"
          placeholder="Buscar por nome, plataforma ou gênero"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar jogos"
          className="h-11 w-full rounded-full border border-border bg-card pr-10 pl-12 text-sm text-foreground outline-none
            transition placeholder:text-muted focus:border-border-strong focus:bg-card focus:ring-4 focus:ring-accent-soft"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            aria-label="Limpar busca"
            className="absolute top-1/2 right-3 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-hover hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* MENU DO USUÁRIO */}
      <div className="ml-auto">
        <UserMenu onNavigate={onNavigate} />
      </div>
    </header>
  )
}

export default Topbar
