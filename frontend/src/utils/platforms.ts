// Metadados visuais de cada plataforma (nome amigável + cor do ícone).
// Console novo: adicione aqui, a cor no index.css e os formatos em backend/services/platforms.py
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
    "NES": { label: "Nintendo (NES)", color: "bg-platform-nes" },
    "GBA": { label: "Game Boy Advance", color: "bg-platform-gba" },
    "GBC": { label: "Game Boy Color", color: "bg-platform-gbc" },
    "GB": { label: "Game Boy", color: "bg-platform-gb" },
    "GameCube": { label: "GameCube", color: "bg-platform-gc" },
    "Wii": { label: "Nintendo Wii", color: "bg-platform-wii" },
    "Wii U": { label: "Nintendo Wii U", color: "bg-platform-wiiu" },
    "PSP": { label: "PlayStation Portable (PSP)", color: "bg-platform-psp" },
    "PS Vita": { label: "PlayStation Vita", color: "bg-platform-vita" },
    "PlayStation": { label: "PlayStation 1", color: "bg-platform-ps1" },
    "PlayStation 3": { label: "PlayStation 3", color: "bg-platform-ps3" },
    "Mega Drive": { label: "Mega Drive / Genesis", color: "bg-platform-md" },
    "Master System": { label: "Master System", color: "bg-platform-sms" },
    "Game Gear": { label: "Game Gear", color: "bg-platform-gg" },
    "Sega Saturn": { label: "Sega Saturn", color: "bg-platform-saturn" },
    "Dreamcast": { label: "Dreamcast", color: "bg-platform-dc" },
    "Atari 2600": { label: "Atari 2600", color: "bg-platform-atari" },
    "Xbox": { label: "Xbox", color: "bg-platform-xbox" },
    "Xbox 360": { label: "Xbox 360", color: "bg-platform-xbox360" },
}

export function platformInfo(platform: string): PlatformInfo {
    return PLATFORMS[platform] ?? { label: platform, color: "bg-platform-other" }
}

/** Ordem das fileiras da biblioteca */
export const PLATFORM_ORDER = Object.keys(PLATFORMS)

/** Opções dos campos de escolher console. O value é o nome usado no backend. */
export const PLATFORM_OPTIONS = Object.entries(PLATFORMS).map(([value, { label }]) => ({ value, label }))
