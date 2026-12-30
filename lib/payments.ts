const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://scamfreeind.in"
const SDK_URL = "https://sdk.cashfree.com/js/v3/cashfree.js"

export type Payment = {
    reference: string
    title: string
    customer_name: string
    customer_email: string
    total_amount: string
    remaining_amount: number
    status: "pending" | "partially_paid" | "paid" | "cancelled"
    installments: { number: number; amount: string; due_date: string | null; paid: boolean }[]
    /** The checkout the customer just came back from */
    order: { amount: string; status: string; attempt: string | null } | null
}

type Cashfree = {
    checkout: (options: { paymentSessionId: string; redirectTarget: "_self" }) => Promise<{ error?: { message?: string } } | undefined>
}

declare global {
    interface Window {
        Cashfree?: (options: { mode: "sandbox" | "production" }) => Cashfree
    }
}

/** Errors carry a message that can be shown to the customer. */
async function request<T>(path: string, body?: object): Promise<T> {
    let response: Response
    try {
        response = await fetch(`${API_URL}/api/payments${path}`, {
            method: body ? "POST" : "GET",
            headers: { Accept: "application/json", ...(body && { "Content-Type": "application/json" }) },
            body: body && JSON.stringify(body),
            cache: "no-store",
        })
    } catch {
        throw new Error("Could not connect. Please check your internet and try again.")
    }

    const json = await response.json().catch(() => null)
    if (response.ok && json) return json.data as T
    if (response.status === 404 && path) throw new Error("This payment link is not valid. Please check the link or contact us.")
    if (response.status === 429) throw new Error("Too many tries. Please wait a minute and try again.")
    if (response.status < 500 && json?.message) throw new Error(json.message)
    throw new Error("Something went wrong. Please try again in a minute.")
}

export const getPayment = (token: string, order?: string | null) =>
    request<Payment>(`/${encodeURIComponent(token)}${order ? `?order=${encodeURIComponent(order)}` : ""}`)

export const createPayment = (details: { amount: string; name: string; email: string; phone: string }) =>
    request<{ token: string }>("", details)

/** Sends the customer to Cashfree. They come back to /payment/?ref=...&order=... */
export async function openCheckout(token: string): Promise<void> {
    const [session] = await Promise.all([
        request<{ payment_session_id: string; mode: "sandbox" | "production" }>(`/${encodeURIComponent(token)}/checkout`, { accept_terms: true }),
        loadSdk(),
    ])
    const result = await window.Cashfree!({ mode: session.mode }).checkout({ paymentSessionId: session.payment_session_id, redirectTarget: "_self" })
    if (result?.error) throw new Error(result.error.message || "The payment page could not be opened. Please try again.")
}

function loadSdk(): Promise<void> {
    if (window.Cashfree) return Promise.resolve()

    return new Promise((resolve, reject) => {
        const script = document.createElement("script")
        script.src = SDK_URL
        script.onload = () => resolve()
        script.onerror = () => {
            script.remove()
            reject(new Error("The payment page could not be loaded. Please check your internet and try again."))
        }
        document.head.appendChild(script)
    })
}
