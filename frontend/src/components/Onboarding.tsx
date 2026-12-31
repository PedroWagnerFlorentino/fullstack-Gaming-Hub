import { createPortal } from "react-dom"
import { useEffect, useState, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import FolderInput from "./FolderInput"
import EmulatorManager from "./EmulatorManager"
import IgdbCard from "./IgdbCard"
import { useGames } from "../context/GamesContext"
import { useNavigation } from "../context/NavigationContext"

/** Tutorial da primeira abertura. Usa os mesmos componentes de Configurações e Perfil: o que é feito aqui já vale. */
function Onboarding() {
    const { closeTutorial } = useNavigation()
    const { allGames, pendingRoms } = useGames()
    const choosing = pendingRoms.length > 0
    const [step, setStep] = useState(0)

    useEffect(() => {
        if (choosing) return // com a escolha de console aberta, o Esc é dela
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeTutorial() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [closeTutorial, choosing])

    const steps: { title: string, text: string, content: ReactNode }[] = [
        {
            title: "Adicione seus jogos",
            text: "Escolha a pasta onde estão os arquivos dos jogos. São aceitos diversos consoles e jogos, caso não encontre um específico entre em contato. Posteriormente esse cadastro pode ser feito pela aba opções pelo menu lateral!",
            content: (
                <>
                    <FolderInput />
                    {allGames.length > 0 && (
                        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
                            <Check className="size-4" /> {allGames.length} {allGames.length === 1 ? "jogo" : "jogos"} na biblioteca
                        </p>
                    )}
                </>
            ),
        },
        {
            title: "Escolha os emuladores",
            text: "Diga qual programa abre os jogos de cada plataforma. Você pode cadastrar só os que usa agora. Caso queira cadastrar posteriormente acesse a aba opções pelo menu lateral",
            content: <EmulatorManager />,
        },
        {
            title: "Conecte o IGDB, se quiser",
            text: "Usamos o IGDB para pegar dados dos jogos e personalizá-los com capas, trailers, entre outros. Este passo é opcional e pode ser feito depois, no seu perfil!",
            content: <IgdbCard />,
        },
    ]

    const { title, text, content } = steps[step]
    const isLast = step === steps.length - 1

    return createPortal(
        <div className="animate-fade-in fixed inset-0 z-50 grid place-items-center bg-art-veil/85 p-6">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="tutorial-title"
                className="animate-scale-in flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border-strong bg-popover shadow-2xl shadow-shade/50"
            >
                <header className="px-8 pt-8">
                    <div className="flex gap-2" aria-hidden>
                        {steps.map((item, index) => (
                            <span key={item.title} className={`h-1.5 flex-1 rounded-full transition-colors ${index <= step ? "bg-primary" : "bg-inset"}`} />
                        ))}
                    </div>
                    <p className="mt-5 text-sm text-muted">Passo {step + 1} de {steps.length}</p>
                    <h1 id="tutorial-title" className="font-display text-3xl font-bold text-foreground">{title}</h1>
                    <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-foreground-soft">{text}</p>
                </header>

                <div className="min-h-64 flex-1 overflow-y-auto p-8">{content}</div>

                <footer className="flex items-center gap-3 border-t border-border px-8 py-5">
                    {!isLast && <button className="text-sm text-muted hover:text-foreground" onClick={closeTutorial}>Pular tutorial</button>}
                    <div className="ml-auto flex gap-3">
                        {step > 0 && <button className="btn-ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" /> Voltar</button>}
                        <button className="btn-primary" onClick={() => isLast ? closeTutorial() : setStep(step + 1)}>
                            {isLast ? <>Concluir <Check className="size-4" /></> : <>Continuar <ArrowRight className="size-4" /></>}
                        </button>
                    </div>
                </footer>
            </div>
        </div>,
        document.body
    )
}

export default Onboarding
