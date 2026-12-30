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
}

export interface Emulator {
    id: number;
    platform: string;
    emulator_path: string;
}

export type AvatarColor = "blue" | "cyan" | "violet" | "pink" | "amber" | "emerald"

export interface UserProfile {
    username: string;
    bio: string;
    avatar_color: AvatarColor;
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
