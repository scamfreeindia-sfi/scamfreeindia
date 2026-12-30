import { useCallback, useRef, useState } from "react"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://scamfreeind.in"

type LeadStatus = "idle" | "sending" | "sent"

/**
 * Optimistic lead submission: the form is replaced by its result panel as soon
 * as `status` is "sending", and comes back with `error` if the request fails.
 * The panel must only claim success once `status` is "sent".
 */
export function useOptimisticLead(path: "/api/scam/lead" | "/api/lawyer/lead") {
    const [status, setStatus] = useState<LeadStatus>("idle")
    const [error, setError] = useState("")
    const inFlight = useRef(false)

    const submit = useCallback(
        async (payload: Record<string, string>): Promise<boolean> => {
            if (inFlight.current) return false
            inFlight.current = true
            setError("")
            setStatus("sending")

            try {
                const res = await fetch(`${API_URL}${path}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                    keepalive: true, // still delivered if the visitor leaves the page
                })
                if (res.ok) {
                    setStatus("sent")
                    return true
                }
                const data = await res.json().catch(() => ({}))
                setError(data.message || "We could not send your request. Please try again.")
            } catch (err) {
                console.error("Lead submission failed:", err)
                setError("Could not connect to service. Please check your connection and try again.")
            } finally {
                inFlight.current = false
            }

            setStatus("idle")
            return false
        },
        [path]
    )

    const reset = useCallback(() => {
        if (inFlight.current) return
        setStatus("idle")
        setError("")
    }, [])

    return { status, error, setError, submit, reset }
}
