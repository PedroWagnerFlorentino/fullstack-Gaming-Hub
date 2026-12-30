// Metadados visuais de cada plataforma (nome amigável + cor do ícone)
// Classes completas para o Tailwind detectar.
interface PlatformInfo {
    label: string
    color: string
}

const PLATFORMS: Record<string, PlatformInfo> = {
    "Nintendo Switch": { label: "Nintendo Switch", color: "bg-red-500" },
    "PlayStation2": { label: "PlayStation 2", color: "bg-blue-600" },
    "Nintendo 3DS": { label: "Nintendo 3DS", color: "bg-rose-500" },
    "Nintendo DS": { label: "Nintendo DS", color: "bg-slate-500" },
    "N64": { label: "Nintendo 64", color: "bg-emerald-500" },
    "SNES": { label: "Super Nintendo", color: "bg-violet-500" },
    "GBA": { label: "Game Boy Advance", color: "bg-indigo-500" },
}

export function platformInfo(platform: string): PlatformInfo {
    return PLATFORMS[platform] ?? { label: platform, color: "bg-slate-500" }
}

/** Ordem das fileiras da biblioteca */
export const PLATFORM_ORDER = Object.keys(PLATFORMS)
