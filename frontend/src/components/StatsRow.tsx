import type { ReactNode } from "react"

const TONES = {
    accent: "bg-accent-soft text-accent",
    companion: "bg-accent-2-soft text-accent-2",
}

export function StatCard({ icon, label, value, tone }: { icon: ReactNode, label: string, value: ReactNode, tone: keyof typeof TONES }) {
    return (
        <div className="surface flex items-center gap-4 p-4 transition hover:border-border-strong">
            <div className={`grid size-11 place-items-center rounded-xl ${TONES[tone]}`}>{icon}</div>
            <div>
                <p className="font-display text-2xl leading-none font-bold text-foreground">{value ?? "—"}</p>
                <p className="mt-1 text-xs text-foreground-soft">{label}</p>
            </div>
        </div>
    )
}
