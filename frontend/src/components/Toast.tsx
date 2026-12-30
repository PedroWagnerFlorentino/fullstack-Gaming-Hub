import { CheckCircle2, XCircle } from "lucide-react"
import { useToast } from "../context/ToastContext"
import { useEffect, useState } from "react"

// precisa bater com a duração da animação toast-out (index.css)
const EXIT_DURATION = 300

function Toast() {
    const { feedback, clear } = useToast()
    const [displayed, setDisplayed] = useState(feedback)
    const [isLeaving, setLeaving] = useState(false)

    useEffect(() => {
        if (feedback) {
            setDisplayed(feedback)
            setLeaving(false)
            return
        }

        if (displayed) {
            setLeaving(true)
            const timer = setTimeout(() => setDisplayed(null), EXIT_DURATION)
            return () => clearTimeout(timer)
        }
    }, [feedback])

    if (!displayed) return null

    const isSuccess = displayed.type === "success"

    return (
        <div
            role="status"
            onClick={clear}
            className={`fixed top-20 left-1/2 z-[60] -translate-x-1/2 flex max-w-md cursor-pointer items-start gap-3 rounded-2xl border bg-popover px-4 py-3 text-sm whitespace-pre-line text-foreground
                shadow-2xl shadow-shade/40 
                ${isSuccess ? "border-success/40" : "border-danger/40"}
                ${isLeaving ? "animate-toast-out" : "animate-toast-in"}`}
        >
            {isSuccess
                ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" />}
            <span>{displayed.message}</span>
        </div>
    )
}

export default Toast
