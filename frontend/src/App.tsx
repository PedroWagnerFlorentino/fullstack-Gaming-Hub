import { useEffect, useRef, useState } from "react"
import Topbar from "./components/Layout/Topbar"
import Sidebar from "./components/Layout/Sidebar"
import LibraryPage, { type LibraryView } from "./pages/LibraryPage"
import Settings from "./pages/Settings"
import ProfilePage from "./pages/ProfilePage"
import Toast from "./components/Toast"

export type PageId = "library" | "favorites" | "settings" | "profile"

function App() {
  const [search, setSearch] = useState("")
  const [activePage, setActivePage] = useState<PageId>("library")
  const [libraryView, setLibraryView] = useState<LibraryView>({ mode: "rows", platform: "all" })
  const mainRef = useRef<HTMLElement>(null)

  // volta ao topo ao trocar de página
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [activePage, libraryView.platform])

  const navigate = (page: PageId) => {
    setActivePage(page)
    if (page !== "library") setSearch("")
    if (page === "library") setLibraryView(view => ({ ...view, platform: "all" }))
  }

  // clique numa plataforma da sidebar → biblioteca em grade filtrada
  const openPlatform = (platform: string) => {
    setActivePage("library")
    setSearch("")
    setLibraryView({ mode: "grid", platform })
  }

  const renderPage = () => {
    switch (activePage) {
      case "settings": return <Settings />
      case "profile": return <ProfilePage onNavigate={navigate} />
      default: return <LibraryPage search={search} view={libraryView} onViewChange={setLibraryView} />
    }
  }

  return (
    <div className="relative flex h-screen overflow-clip bg-linear-to-br from-base-850 via-base-950 to-base-950">
      {/* luzes de fundo (usam a cor de destaque) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-48 right-[10%] size-[640px] rounded-full bg-accent-500/15 blur-[140px]" />
        <div className="absolute top-1/2 -left-40 size-[520px] rounded-full bg-glow-500/10 blur-[140px]" />
        <div className="absolute -right-32 -bottom-48 size-[520px] rounded-full bg-accent-600/10 blur-[140px]" />
      </div>

      <Toast />

      <Sidebar
        activePage={activePage}
        activePlatform={activePage === "library" ? libraryView.platform : null}
        onNavigate={navigate}
        onOpenPlatform={openPlatform}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar
          search={search}
          setSearch={(value) => {
            setSearch(value)
            if (activePage !== "library") setActivePage("library")
          }}
          onNavigate={navigate}
        />

        <main ref={mainRef} className="flex flex-1 flex-col overflow-y-auto pb-10">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}

export default App
