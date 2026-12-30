/** 5400 → "1 h 30 min" */
export function formatPlaytime(seconds: number): string {
    if (seconds < 60) return seconds > 0 ? "menos de 1 min" : "0 min"
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours === 0) return `${minutes} min`
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
}

/** Data do backend (UTC) → "hoje", "ontem", "há 3 dias" ou "12/11/2026" */
export function formatDay(iso: string): string {
    const date = new Date(iso)
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000)
    if (days <= 0) return "hoje"
    if (days === 1) return "ontem"
    if (days < 7) return `há ${days} dias`
    return date.toLocaleDateString("pt-BR")
}
