"use client"

import Image from "next/image"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Send, X } from "lucide-react"
import { asksForContact, parseReply } from "@/lib/chat-reply"
import ChatContactForm from "./ChatContactForm"

type ChatMessage = {
    role: "assistant" | "user"
    content: string
}

type ChatResponse = {
    reply: string
    lead_saved: boolean
}

function isChatResponse(value: unknown): value is ChatResponse {
    return (
        typeof value === "object" &&
        value !== null &&
        "reply" in value &&
        typeof value.reply === "string" &&
        "lead_saved" in value &&
        typeof value.lead_saved === "boolean"
    )
}

// The first five are the backend's own topics: sending one directly skips its
// "Welcome, please choose an option" menu.
const quickActions = [
    "Stock Broker Issue",
    "Advisory Issue",
    "Listed Company Issue",
    "Existing Complaint",
    "I lost money in a scam",
    "How do I report a scam?",
    "What evidence should I collect?",
    "Others",
]

const REPLY_TIMEOUT_MS = 30000

const chipClass =
    "rounded-full border border-brand-border bg-brand-card px-3 py-2 text-left text-xs font-medium text-brand-primary transition-colors hover:border-brand-green/70 hover:bg-brand-section disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"

const initialMessages: ChatMessage[] = [
    {
        role: "assistant",
        content:
            "Hi, I’m the ScamFree India chat assistant. What can we help you with?",
    },
]

const fallbackReply =
    "I couldn't connect to the chat service right now. If money was just taken from you, call the 1930 cyber fraud helpline now."

export default function Chatbot() {
    const [isOpen, setIsOpen] = useState(false)
    const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
    const [input, setInput] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const [hasStartedChat, setHasStartedChat] = useState(false)
    const [leadSaved, setLeadSaved] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const messageEndRef = useRef<HTMLDivElement>(null)
    const requestInProgressRef = useRef(false)
    const sessionIdRef = useRef("")

    useEffect(() => {
        if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
            sessionIdRef.current = crypto.randomUUID()
        }
    }, [])

    useEffect(() => {
        if (isOpen) inputRef.current?.focus()
    }, [isOpen])

    useEffect(() => {
        messageEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, isLoading, isOpen, hasFailed])

    function sendMessage(content: string) {
        const trimmedContent = content.trim()
        if (!trimmedContent || requestInProgressRef.current) return
        void requestReply([...messages, { role: "user", content: trimmedContent }])
    }

    async function requestReply(updatedMessages: ChatMessage[]) {
        if (requestInProgressRef.current) return
        requestInProgressRef.current = true
        setHasFailed(false)
        setHasStartedChat(true)
        setMessages(updatedMessages)
        setInput("")
        setIsLoading(true)

        try {
            const response = await fetch("https://scamfreeind.in/api/scamfree/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    source_page: window.location.href,
                    session_id: sessionIdRef.current,
                    messages: updatedMessages,
                }),
                signal: AbortSignal.timeout(REPLY_TIMEOUT_MS),
            })

            const result: unknown = await response.json()
            if (!isChatResponse(result)) {
                throw new Error("Chat response did not match the expected format")
            }

            setMessages((currentMessages) => [
                ...currentMessages,
                { role: "assistant", content: result.reply },
            ])
            if (result.lead_saved) setLeadSaved(true)
        } catch {
            // Shown separately: an error is not part of the conversation sent to the AI.
            setHasFailed(true)
        } finally {
            requestInProgressRef.current = false
            setIsLoading(false)
        }
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        sendMessage(input)
    }

    const lastMessage = messages[messages.length - 1]
    const isAwaitingVisitor = hasStartedChat && !isLoading && lastMessage.role === "assistant"
    const replyOptions = isAwaitingVisitor ? parseReply(lastMessage.content).options : []
    const showContactForm = isAwaitingVisitor && !leadSaved && asksForContact(lastMessage.content)

    return (
        <div className="fixed bottom-6 right-6 z-50">
            <section
                aria-label="ScamFree India chat"
                aria-hidden={!isOpen}
                role="dialog"
                aria-modal="false"
                className={`fixed bottom-24 right-6 flex h-[520px] w-[360px] max-h-[80vh] max-w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-bg text-brand-primary shadow-[0_16px_50px_-16px_rgba(0,0,0,0.55)] transition-all duration-200 ease-out motion-reduce:transition-none ${
                    isOpen
                        ? "pointer-events-auto visible translate-y-0 scale-100 opacity-100"
                        : "pointer-events-none invisible translate-y-2 scale-[0.98] opacity-0"
                }`}
            >
                <header className="flex shrink-0 items-center justify-between border-b border-brand-green/30 bg-brand-green px-5 py-4 text-brand-bg">
                    <div className="flex items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/90 bg-white shadow-sm ring-2 ring-white/20">
                            <Image
                                src="/logo.webp"
                                alt=""
                                width={44}
                                height={44}
                                className="h-full w-full object-cover"
                            />
                        </div>                        
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        aria-label="Close chat"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-brand-bg/75 transition-colors hover:bg-brand-bg/10 hover:text-brand-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-bg"
                    >
                        <X aria-hidden="true" size={18} />
                    </button>
                </header>

                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5" aria-live="polite" aria-relevant="additions text">
                    {messages.map((message, index) => {
                        const isUser = message.role === "user"
                        return (
                            <div key={`${message.role}-${index}`} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                                <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                                    isUser
                                        ? "rounded-br-md bg-brand-green text-brand-bg"
                                        : "rounded-bl-md border border-brand-border bg-brand-card text-brand-primary"
                                }`}>
                                    {isUser ? message.content : parseReply(message.content).text}
                                </p>
                            </div>
                        )
                    })}

                    {!hasStartedChat && (
                        <div className="flex flex-wrap gap-2 pl-1">
                            {quickActions.map((action) => (
                                <button
                                    key={action}
                                    type="button"
                                    onClick={() => sendMessage(action)}
                                    disabled={isLoading}
                                    className={chipClass}
                                >
                                    {action}
                                </button>
                            ))}
                        </div>
                    )}

                    {replyOptions.length > 0 && (
                        <div className="flex flex-wrap gap-2 pl-1" role="group" aria-label="Choose an option">
                            {replyOptions.map((option) => (
                                <button key={option} type="button" onClick={() => sendMessage(option)} className={chipClass}>
                                    {option}
                                </button>
                            ))}
                        </div>
                    )}

                    {showContactForm && <ChatContactForm key={messages.length} onSubmit={sendMessage} />}

                    {hasFailed && (
                        <div role="alert" className="max-w-[85%] space-y-2 rounded-2xl rounded-bl-md border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm leading-relaxed">
                            <p>{fallbackReply}</p>
                            <button type="button" onClick={() => void requestReply(messages)} className="font-bold text-brand-green hover:underline">
                                Try again
                            </button>
                        </div>
                    )}

                    {isLoading && (
                        <div className="flex justify-start" role="status" aria-label="Replying">
                            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-brand-border bg-brand-card px-4 py-3">
                                <span className="sr-only">ScamFree India is typing</span>
                                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-secondary [animation-delay:-0.3s]" />
                                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-secondary [animation-delay:-0.15s]" />
                                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-secondary" />
                            </div>
                        </div>
                    )}

                    {leadSaved && (
                        <div className="flex justify-center">
                            <p className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-center text-xs text-emerald-300">
                                <span aria-hidden="true">✓ </span>
                                Your details have been shared with our team
                            </p>
                        </div>
                    )}
                    <div ref={messageEndRef} />
                </div>

                <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-2 border-t border-brand-border bg-brand-card p-3">
                    <label className="sr-only" htmlFor="scamfree-chat-input">Type your message</label>
                    <input
                        ref={inputRef}
                        id="scamfree-chat-input"
                        type="text"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Type your message..."
                        autoComplete="off"
                        maxLength={500}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-primary outline-none transition-colors placeholder:text-brand-secondary focus:border-brand-green/70 focus:ring-2 focus:ring-brand-green/15"
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        aria-label="Send message"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-green text-brand-bg transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:bg-brand-border disabled:text-brand-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                    >
                        <Send aria-hidden="true" size={17} strokeWidth={1.8} />
                    </button>
                </form>
            </section>

            <div className="relative">
                {!isOpen && (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-brand-green/25 animate-ping motion-reduce:animate-none" />
                )}
                <button
                    type="button"
                    onClick={() => setIsOpen((open) => !open)}
                    aria-label={isOpen ? "Close chat" : "Open chat"}
                    aria-expanded={isOpen}
                    className={`relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full transition duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-green motion-reduce:transition-none ${
                        isOpen
                            ? "bg-brand-green text-brand-bg shadow-[0_10px_28px_-4px_rgba(255,165,0,0.45)]"
                            : "border-2 border-brand-green bg-brand-card ring-4 ring-brand-green/15 shadow-[0_12px_32px_-4px_rgba(255,165,0,0.45)]"
                    }`}
                >
                    {isOpen ? (
                        <X aria-hidden="true" size={22} strokeWidth={1.8} />
                    ) : (
                        <Image
                            src="/logo.webp"
                            alt=""
                            width={64}
                            height={64}
                            className="h-full w-full object-cover"
                        />
                    )}
                </button>
                {!isOpen && (
                    <span aria-hidden="true" className="pointer-events-none absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-brand-card" />
                )}
            </div>
        </div>
    )
}
