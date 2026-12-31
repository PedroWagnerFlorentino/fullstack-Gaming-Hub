import type { Game, IgnoredGame, Emulator, PlaySession, PlayStats, UserProfile, IgdbStatus, EnrichResult, RomChoice, ScanResult } from "../types/Games";

import { ApiError } from "../utils/errors"
import { setBackendOnline } from "./backendStatus"

export const API_URL = "http://localhost:8000"

/** Pergunta se o backend está de pé e atualiza o aviso na tela */
export async function pingBackend(): Promise<boolean> {
    const online = await fetch(`${API_URL}/`).then(() => true, () => false)
    setBackendOnline(online)
    return online
}

/**
 * Faz a requisição e já trata os erros, sempre como ApiError:
 * sem resposta → código "offline"; resposta 4xx/5xx → mensagem do `detail` do FastAPI.
 */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: { "Content-Type": "application/json", ...init.headers },
    }).catch(() => null)

    if (!response) {
        // um erro interno do backend também chega sem resposta (vem sem os cabeçalhos de CORS),
        // então confirma antes de avisar que ele caiu
        if (await pingBackend()) throw new ApiError("O Gaming Hub teve um erro interno. Tente de novo.")
        throw new ApiError("O serviço do Gaming Hub não está respondendo.", "offline")
    }
    setBackendOnline(true)

    if (!response.ok) {
        const body = await response.json().catch(() => null)
        const detail = body?.detail // texto simples ou { code, message }
        const message = detail?.message ?? (typeof detail === "string" ? detail : `Erro ${response.status}`)
        throw new ApiError(message, detail?.code ?? null)
    }
    return response.json()
}

export function postGames(folders: string[]): Promise<ScanResult> {
    return request("/games/scan", { method: "POST", body: JSON.stringify({ folders }) })
}

/** Cadastra os arquivos em que a pessoa escolheu o console */
export function addGames(games: RomChoice[]): Promise<ScanResult> {
    return request("/games/add", { method: "POST", body: JSON.stringify({ games }) })
}

export function patchPlatform(game_id: number, platform: string): Promise<{ id: number, platform: string }> {
    return request(`/games/${game_id}/platform`, { method: "PATCH", body: JSON.stringify({ platform }) })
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

// ── Remover e ignorar ──
export function deleteGame(game_id: number): Promise<{ id: number }> {
    return request(`/games/${game_id}`, { method: "DELETE" })
}

export function patchIgnored(game_id: number, is_ignored: boolean): Promise<{ id: number, is_ignored: boolean }> {
    return request(`/games/${game_id}/ignored`, { method: "PATCH", body: JSON.stringify({ is_ignored }) })
}

export function getIgnoredGames(): Promise<IgnoredGame[]> {
    return request("/games/ignored")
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
