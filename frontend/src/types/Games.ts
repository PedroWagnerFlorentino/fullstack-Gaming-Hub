export interface Game {
    id: number;
    title: string;
    platform: string;
    emulator?: string;
    cover: string | null;
    genres: string | null;
    summary: string | null;
    trailer_video_id?: string | null;
    banner?: string | null;
    rom_path: string;
    is_favorite: boolean;
    is_playing: boolean;
    playtime_seconds: number;
    last_played: string | null; // data ISO em UTC
}

/** Jogo escondido da biblioteca, que o scan não adiciona de novo */
export type IgnoredGame = Pick<Game, "id" | "title" | "platform" | "cover" | "rom_path">

/** Arquivo que serve para mais de um console: a pessoa escolhe qual é */
export interface PendingRom {
    rom_path: string;
    options: string[];
}

export interface RomChoice {
    rom_path: string;
    platform: string;
}

export interface ScanResult {
    added: number;
    pending: PendingRom[];
}

export interface PlaySession {
    id: number;
    started_at: string;
    ended_at: string;
    duration_seconds: number;
}

export interface PlayStats {
    total_seconds: number;
    sessions: number;
    games_played: number;
    most_played: Pick<Game, "id" | "title" | "platform" | "cover" | "playtime_seconds">[];
}

export interface Emulator {
    id: number;
    platform: string;
    emulator_path: string;
}

export type ThemeColor = "blue" | "cyan" | "violet" | "pink" | "amber" | "emerald"

export type ThemeMode = "dark" | "light"

export interface UserProfile {
    username: string;
    bio: string;
    avatar_color: ThemeColor; // também é a cor do tema
    theme_mode: ThemeMode;
}

export interface IgdbStatus {
    configured: boolean;
    client_id: string | null;
    source: "database" | "env" | null;
}

export interface EnrichResult {
    total: number;
    updated: number;
    not_found: number;
    failed: number;
    stopped_early: boolean;
    pending: number;
}
