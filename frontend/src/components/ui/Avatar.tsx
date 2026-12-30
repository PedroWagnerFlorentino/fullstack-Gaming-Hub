import type { AvatarColor } from "../../types/Games"
import { AVATAR_GRADIENTS } from "./avatarColors"

const SIZES = {
    sm: "size-8 text-sm",
    md: "size-10 text-base",
    lg: "size-24 text-4xl",
}

interface AvatarProps {
    name: string
    color: AvatarColor
    size?: keyof typeof SIZES
    className?: string
}

function Avatar({ name, color, size = "md", className = "" }: AvatarProps) {
    const initial = name.trim().charAt(0).toUpperCase() || "?"
    return (
        <div
            className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br font-display font-bold text-white
                ring-2 ring-white/10 ${AVATAR_GRADIENTS[color] ?? AVATAR_GRADIENTS.blue} ${SIZES[size]} ${className}`}
        >
            {initial}
        </div>
    )
}

export default Avatar
