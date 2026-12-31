import type { ReactNode } from "react"

function Card({ title, action, className = "", children }: { title: string, action?: ReactNode, className?: string, children: ReactNode }) {
    return (
        <section className={`surface p-5 ${className}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    )
}

export default Card
