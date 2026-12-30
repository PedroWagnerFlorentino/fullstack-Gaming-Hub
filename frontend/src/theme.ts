import type { ThemeColor, ThemeMode } from "./types/Games"

/*
  Temas do app. As cores de cada um ficam no index.css ([data-theme="..."]).
  Para criar um tema novo:
    1. copie um bloco [data-theme] no index.css e troque os tons
    2. adicione o id em ThemeColor (types/Games.ts) e na lista abaixo
    3. adicione o id em AVATAR_COLORS no backend (routers/profile.py)
*/
export const THEMES: { id: ThemeColor, label: string }[] = [
    { id: "blue", label: "Azul" },
    { id: "cyan", label: "Ciano" },
    { id: "violet", label: "Violeta" },
    { id: "pink", label: "Rosa" },
    { id: "amber", label: "Laranja" },
    { id: "emerald", label: "Verde" },
]

export interface Theme {
    color: ThemeColor
    mode: ThemeMode
}

const STORAGE_KEY = "gaming-hub:theme"
const DEFAULT_THEME: Theme = { color: "blue", mode: "dark" }

/** Troca o tema do app inteiro e guarda para a próxima abertura. */
export function applyTheme({ color, mode }: Theme) {
    const root = document.documentElement
    root.dataset.theme = color
    root.dataset.mode = mode
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ color, mode }))
}

/** Último tema usado: evita piscar outra cor enquanto o backend não responde. */
export function savedTheme(): Theme {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
        if (THEMES.some(t => t.id === saved?.color)) {
            return { color: saved.color, mode: saved.mode === "light" ? "light" : "dark" }
        }
    } catch { /* valor inválido: usa o padrão */ }
    return DEFAULT_THEME
}
