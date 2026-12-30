const SIZES = {
    sm: "size-8 text-sm",
    md: "size-10 text-base",
    lg: "size-24 text-4xl",
}

interface AvatarProps {
    name: string
    size?: keyof typeof SIZES
    className?: string
}

function Avatar({ name, size = "md", className = "" }: AvatarProps) {
    const initial = name.trim().charAt(0).toUpperCase() || "?"
    return (
        <div
            className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br font-display font-bold text-primary-foreground
                ring-2 ring-border from-primary-end to-primary ${SIZES[size]} ${className}`}
        >
            {initial}
        </div>
    )
}

export default Avatar
