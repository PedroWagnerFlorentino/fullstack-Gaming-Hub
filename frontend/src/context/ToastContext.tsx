import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
export type Feedback = { type: "success" | "error"; message: string } | null

interface ToastProps {
    feedback: Feedback
    showSuccess: (message: string) => void
    showError: (message: string) => void
    clear: () => void
}

const ToastContext = createContext<ToastProps | undefined>(undefined)

export function ToastProvider({ children, duration = 4000, errorDuration = 7000 }: { children: ReactNode; duration?: number; errorDuration?: number }) {
    const [feedback, setFeedback] = useState<Feedback>(null)

    const showSuccess = useCallback((message: string) => setFeedback({ type: "success", message }), [])
    const showError = useCallback((message: string) => setFeedback({ type: "error", message }), [])
    const clear = useCallback(() => setFeedback(null), [])

    useEffect(() => {
        if (!feedback) return

        const timer = setTimeout(clear, feedback.type === "error" ? errorDuration : duration) // erro pede mais tempo de leitura
        return () => clearTimeout(timer)

    }, [feedback, clear, duration, errorDuration])

    return (
        <ToastContext.Provider value={{ feedback, showSuccess, showError, clear }}>
            {children}
        </ToastContext.Provider>
    )

}

export function useToast() {
    const context = useContext(ToastContext)
    if (!context) throw new Error("useToast deve ser usado dentro de um ToastProvider")
    return context
}