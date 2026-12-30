import type { AvatarColor } from "../../types/Games"

// Classes completas (não montadas dinamicamente) para o Tailwind conseguir detectá-las
export const AVATAR_GRADIENTS: Record<AvatarColor, string> = {
    blue: "from-blue-400 to-blue-600",
    cyan: "from-cyan-300 to-sky-500",
    violet: "from-violet-400 to-indigo-600",
    pink: "from-pink-400 to-rose-600",
    amber: "from-amber-300 to-orange-500",
    emerald: "from-emerald-300 to-green-600",
}

export const AVATAR_COLOR_LABELS: Record<AvatarColor, string> = {
    blue: "Azul",
    cyan: "Ciano",
    violet: "Violeta",
    pink: "Rosa",
    amber: "Laranja",
    emerald: "Verde",
}

const STORAGE_KEY = "gaming-hub:accent"

/** Aplica a cor de destaque no app inteiro (as variáveis CSS ficam no index.css). */
export function applyAccent(color: AvatarColor) {
    document.documentElement.dataset.accent = color
    localStorage.setItem(STORAGE_KEY, color)
}

/** Recupera a última cor usada — evita o "piscar" de cor ao abrir o app. */
export function restoreAccent() {
    const saved = localStorage.getItem(STORAGE_KEY) as AvatarColor | null
    if (saved && saved in AVATAR_GRADIENTS) document.documentElement.dataset.accent = saved
}
