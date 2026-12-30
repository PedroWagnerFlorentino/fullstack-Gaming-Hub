// Metadados visuais de cada plataforma (nome amigável + cor do ícone)
// Classes completas para o Tailwind detectar.
interface PlatformInfo {
    label: string
    color: string
}

const PLATFORMS: Record<string, PlatformInfo> = {
    "Nintendo Switch": { label: "Nintendo Switch", color: "bg-platform-switch" },
    "PlayStation2": { label: "PlayStation 2", color: "bg-platform-ps2" },
    "Nintendo 3DS": { label: "Nintendo 3DS", color: "bg-platform-3ds" },
    "Nintendo DS": { label: "Nintendo DS", color: "bg-platform-ds" },
    "N64": { label: "Nintendo 64", color: "bg-platform-n64" },
    "SNES": { label: "Super Nintendo", color: "bg-platform-snes" },
    "GBA": { label: "Game Boy Advance", color: "bg-platform-gba" },
}

export function platformInfo(platform: string): PlatformInfo {
    return PLATFORMS[platform] ?? { label: platform, color: "bg-platform-other" }
}

/** Ordem das fileiras da biblioteca */
export const PLATFORM_ORDER = Object.keys(PLATFORMS)
