import type { Game, Emulator, PlaySession, PlayStats, UserProfile, IgdbStatus, EnrichResult } from "../types/Games";

export const API_URL = "http://localhost:8000"

/**
 * Faz a requisição e já trata erros HTTP:
 * se o backend responder 4xx/5xx, lança um Error com a mensagem `detail` do FastAPI.
 */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: { "Content-Type": "application/json", ...init.headers },
    })
    if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.detail ?? `Erro ${response.status}`)
    }
    return response.json()
}

export function postGames(folders: string[]): Promise<Game[]> {
    return request("/games/scan", { method: "POST", body: JSON.stringify({ folders }) })
}

export function getGames(): Promise<Game[]> {
    return request("/games/")
}

export function enrichGames(): Promise<EnrichResult> {
    return request("/games/enrich", { method: "POST" })
}

export function patchFavorite(game_id: number, is_favorite: boolean): Promise<{ id: number, is_favorite: boolean }> {
    return request(`/games/${game_id}/favorite`, { method: "PATCH", body: JSON.stringify({ is_favorite }) })
}

// ── Tempo de jogo ──
export function getSessions(game_id: number, limit = 5): Promise<PlaySession[]> {
    return request(`/games/${game_id}/sessions?limit=${limit}`)
}

export function getStats(): Promise<PlayStats> {
    return request("/stats/")
}

/** Ids dos jogos abertos agora */
export function getPlaying(): Promise<number[]> {
    return request("/stats/playing")
}

// ── Emuladores ──
export function getEmulators(): Promise<Emulator[]> {
    return request("/emulators/")
}

export function postEmulator(platform: string, emulator_path: string): Promise<{ message: string }> {
    return request("/emulators/register-emulators", {
        method: "POST",
        body: JSON.stringify({ platform, emulator_path }),
    })
}

export function deleteEmulator(emulator_id: number): Promise<{ message: string }> {
    return request(`/emulators/del-emulator/${emulator_id}`, { method: "DELETE" })
}

export function launchGame(game_id: number): Promise<{ message: string }> {
    return request(`/emulators/launch/${game_id}`, { method: "POST" })
}

export async function getTrailer(game_id: number): Promise<string | null> {
    const data = await request<{ video_id: string | null }>(`/games/${game_id}/trailer`)
    return data.video_id
}

// ── Perfil ──
export function getUserProfile(): Promise<UserProfile> {
    return request("/profile/user")
}

export function updateUserProfile(profile: UserProfile): Promise<UserProfile> {
    return request("/profile/user", { method: "PUT", body: JSON.stringify(profile) })
}

export function getIgdbStatus(): Promise<IgdbStatus> {
    return request("/profile/get_config")
}

export function setIgdbConfig(client_id: string, client_secret: string): Promise<IgdbStatus> {
    return request("/profile/set_config", { method: "POST", body: JSON.stringify({ client_id, client_secret }) })
}

export function deleteIgdbConfig(): Promise<IgdbStatus> {
    return request("/profile/delete_config", { method: "DELETE" })
}

// ── Seletores nativos (janela do Windows aberta pelo backend) ──
export async function pickFolder(): Promise<string | null> {
    const data = await request<{ path: string | null }>("/system/pick-folder", { method: "POST" })
    return data.path
}

export async function pickExecutable(): Promise<string | null> {
    const data = await request<{ path: string | null }>("/system/pick-executable", { method: "POST" })
    return data.path
}
