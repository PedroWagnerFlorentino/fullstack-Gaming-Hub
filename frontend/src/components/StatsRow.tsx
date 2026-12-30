import type { ReactNode } from "react"

const TONES = {
    accent: "bg-accent-500/20 text-accent-300",
    cyan: "bg-glow-500/20 text-glow-400",
    pink: "bg-pink-500/20 text-pink-300",
    amber: "bg-amber-500/20 text-amber-300",
}

export function StatCard({ icon, label, value, tone }: { icon: ReactNode, label: string, value: ReactNode, tone: keyof typeof TONES }) {
    return (
        <div className="surface flex items-center gap-4 p-4 transition hover:border-white/20">
            <div className={`grid size-11 place-items-center rounded-xl ${TONES[tone]}`}>{icon}</div>
            <div>
                <p className="font-display text-2xl leading-none font-bold text-white">{value ?? "—"}</p>
                <p className="mt-1 text-xs text-slate-300">{label}</p>
            </div>
        </div>
    )
}
