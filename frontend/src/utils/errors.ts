/** Erro vindo do backend. O `code` permite reagir ao tipo do erro sem depender do texto. */
export class ApiError extends Error {
    readonly code: string | null

    constructor(message: string, code: string | null = null) {
        super(message)
        this.code = code
    }
}

export const errorCode = (error: unknown) => error instanceof ApiError ? error.code : null

export const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback

/** Backend fora do ar: o aviso fixo no topo já explica, então não precisa de toast */
export const isOffline = (error: unknown) => errorCode(error) === "offline"
