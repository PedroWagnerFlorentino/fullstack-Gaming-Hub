import { Search, X } from "lucide-react"
import UserMenu from "./UserMenu"
import type { PageId } from "../../App"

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
        <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-slate-400 transition group-focus-within:text-accent-300" />
        <input
          type="text"
          placeholder="Buscar jogos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar jogos"
          className="h-11 w-full rounded-full border border-white/10 bg-base-800/50 pr-10 pl-12 text-sm text-slate-100 outline-none backdrop-blur-md
            transition placeholder:text-slate-400/80 focus:border-accent-400/50 focus:bg-base-800/70 focus:ring-4 focus:ring-accent-500/15"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            aria-label="Limpar busca"
            className="absolute top-1/2 right-3 grid size-6 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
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
