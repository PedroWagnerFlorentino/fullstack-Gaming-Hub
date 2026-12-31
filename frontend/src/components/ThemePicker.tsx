import { Check, Moon, Sun } from "lucide-react"
import { useProfile } from "../context/ProfileContext"
import { useToast } from "../context/ToastContext"
import { THEMES, type Theme } from "../theme"
import { errorMessage } from "../utils/errors"

const MODES = [
    { id: "dark", label: "Escuro", Icon: Moon },
    { id: "light", label: "Claro", Icon: Sun },
] as const

/** Escolha de cor e modo (claro/escuro). Aplica e salva na hora. */
function ThemePicker() {
    const { user, changeTheme } = useProfile()
    const { showError } = useToast()

    const change = (changes: Partial<Theme>) => {
        changeTheme(changes).catch(error => showError(errorMessage(error, "Não foi possível salvar o tema.")))
    }

    return (
        <div className="flex flex-col gap-5">
            <div role="group" aria-label="Modo" className="flex w-fit rounded-xl border border-border bg-inset p-1">
                {MODES.map(({ id, label, Icon }) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={user.theme_mode === id}
                        onClick={() => change({ mode: id })}
                        className={`flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition
                            ${user.theme_mode === id ? "bg-primary text-primary-foreground" : "text-foreground-soft hover:text-foreground"}`}
                    >
                        <Icon className="size-4" /> {label}
                    </button>
                ))}
            </div>

            <div role="group" aria-label="Cor" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {THEMES.map(({ id, label }) => {
                    const active = user.avatar_color === id
                    return (
                        // data-theme aqui faz as classes tone-* usarem a paleta deste tema
                        <button
                            key={id}
                            type="button"
                            data-theme={id}
                            aria-pressed={active}
                            onClick={() => change({ color: id })}
                            className="group text-left"
                        >
                            <span className={`flex h-16 overflow-hidden rounded-xl transition
                                ${active ? "ring-3 ring-tone-600 ring-offset-3 ring-offset-popover" : "ring-1 ring-border group-hover:ring-2 group-hover:ring-tone-400"}`}>
                                <span className="flex-3 bg-tone-950" />
                                <span className="flex-2 bg-tone-800" />
                                <span className="flex-2 bg-tone-600" />
                                <span className="flex-1 bg-tone-400" />
                                <span className="flex-1 bg-tone-200" />
                                <span className="flex-1 bg-companion" />
                            </span>
                            <span className={`mt-2.5 flex items-center gap-1.5 text-sm ${active ? "font-semibold text-foreground" : "text-foreground-soft"}`}>
                                {label} {active && <Check className="size-4" />}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

export default ThemePicker
