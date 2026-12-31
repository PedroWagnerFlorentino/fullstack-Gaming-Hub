import { useEffect, useRef, useState } from "react"
import Topbar from "./components/Layout/Topbar"
import Sidebar from "./components/Layout/Sidebar"
import LibraryPage, { type LibraryView } from "./pages/LibraryPage"
import FavoritesPage from "./pages/FavoritesPage"
import SearchResults from "./pages/SearchResults"
import Settings from "./pages/Settings"
import ProfilePage from "./pages/ProfilePage"
import OfflineBanner from "./components/OfflineBanner"
import Onboarding from "./components/Onboarding"
import ChoosePlatforms from "./components/ChoosePlatforms"
import Toast from "./components/Toast"
import { useGames } from "./context/GamesContext"
import { useNavigation, type PageId } from "./context/NavigationContext"
import { isTutorialDone } from "./utils/tutorial"

function App() {
  const { page, goTo, search, setSearch, tutorialOpen, openTutorial } = useNavigation()
  const { allGames, loading, error, pendingRoms } = useGames()
  const [libraryView, setLibraryView] = useState<LibraryView>({ mode: "rows", platform: "all" })
  const mainRef = useRef<HTMLElement>(null)
  const searching = search.trim() !== ""

  // volta ao topo ao trocar de página
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [page, libraryView.platform, searching])

  // primeira abertura: biblioteca vazia e tutorial nunca visto
  const isFirstUse = !loading && !error && allGames.length === 0
  useEffect(() => {
    if (isFirstUse && !isTutorialDone()) openTutorial()
  }, [isFirstUse, openTutorial])

  const navigate = (next: PageId) => {
    goTo(next)
    if (next === "library") setLibraryView(view => ({ ...view, platform: "all" }))
  }

  // clique numa plataforma da sidebar → biblioteca em grade filtrada
  const openPlatform = (platform: string) => {
    goTo("library")
    setLibraryView({ mode: "grid", platform })
  }

  const renderPage = () => {
    switch (page) {
      case "favorites": return <FavoritesPage />
      case "settings": return <Settings />
      case "profile": return <ProfilePage onNavigate={navigate} />
      default: return <LibraryPage view={libraryView} onViewChange={setLibraryView} />
    }
  }

  return (
    <div className="relative flex h-screen overflow-clip app-background">
      <Toast />
      {tutorialOpen && <Onboarding />}
      {pendingRoms.length > 0 && <ChoosePlatforms />}

      <Sidebar
        activePage={page}
        activePlatform={page === "library" ? libraryView.platform : null}
        onNavigate={navigate}
        onOpenPlatform={openPlatform}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <Topbar search={search} setSearch={setSearch} onNavigate={navigate} />

        <main ref={mainRef} className="flex flex-1 flex-col overflow-y-auto pb-10">
          {searching && <SearchResults search={search.trim()} />}
          {/* a página fica escondida, não desmontada: limpar a busca volta exatamente para ela */}
          <div className={searching ? "hidden" : "contents"}>{renderPage()}</div>
        </main>
      </div>
    </div>
  )
}

export default App
