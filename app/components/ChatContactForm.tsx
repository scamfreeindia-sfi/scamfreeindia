"use client"

import { useState, type FormEvent } from "react"

const fieldClass =
    "w-full rounded-xl border border-brand-border bg-brand-bg px-3 py-2.5 text-sm text-brand-primary outline-none placeholder:text-brand-secondary focus:border-brand-green/70 focus:ring-2 focus:ring-brand-green/15"

/** Collects everything the assistant asks for in one step. */
export default function ChatContactForm({ onSubmit }: { onSubmit: (message: string) => void }) {
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [email, setEmail] = useState("")
    const [note, setNote] = useState("")
    const [error, setError] = useState("")

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        // Accept +91 / 0 prefixes, spaces and dashes.
        const number = phone.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "")
        if (!name.trim()) return setError("Please enter your name.")
        if (!/^[6-9]\d{9}$/.test(number)) return setError("Please enter a valid 10-digit mobile number.")

        onSubmit(
            [
                `Name: ${name.trim()}`,
                `Phone: ${number}`,
                email.trim() && `Email: ${email.trim()}`,
                note.trim() && `What happened: ${note.trim()}`,
            ]
                .filter(Boolean)
                .join("\n")
        )
    }

    return (
        <form onSubmit={handleSubmit} noValidate aria-label="Your contact details" className="space-y-2 rounded-2xl border border-brand-border bg-brand-card p-3">
            <input aria-label="Name" placeholder="Name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
            <input aria-label="Phone or WhatsApp number" placeholder="Phone / WhatsApp number" type="tel" autoComplete="tel" maxLength={16} value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
            <input aria-label="Email (optional)" placeholder="Email (optional)" type="email" autoComplete="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
            <textarea aria-label="What happened? (optional)" placeholder="What happened? (optional)" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={`${fieldClass} resize-none`} />
            {error && <p role="alert" className="text-xs font-medium text-red-300">{error}</p>}
            <button type="submit" className="w-full rounded-xl bg-brand-green py-2.5 text-sm font-bold text-brand-bg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green">
                Send my details
            </button>
            <p className="text-center text-[11px] text-brand-secondary">Or just type your answer below.</p>
        </form>
    )
}
