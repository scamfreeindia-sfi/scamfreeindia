"use client"

import { useSearchParams } from "next/navigation"
import { useState, type FormEvent } from "react"
import { useDebouncedCallback } from "../hooks/useDebouncedCallback"

const DEBOUNCE_MS = 350

export default function BlogSearch() {
    const urlSearch = useSearchParams().get("search") || ""
    const [query, setQuery] = useState(urlSearch)
    const [submitted, setSubmitted] = useState(urlSearch)
    const [seenUrlSearch, setSeenUrlSearch] = useState(urlSearch)

    // The URL changed from outside this input (back button, "Clear search" link).
    if (urlSearch !== seenUrlSearch) {
        setSeenUrlSearch(urlSearch)
        if (urlSearch !== submitted) {
            setSubmitted(urlSearch)
            setQuery(urlSearch)
        }
    }

    const search = (value: string) => {
        const term = value.trim()
        if (term === submitted) return
        setSubmitted(term)
        // A new search always starts on page 1. The History API updates
        // useSearchParams without a server round trip, and "replace" keeps
        // every intermediate search out of the browser history.
        window.history.replaceState(null, "", term ? `/blog/?search=${encodeURIComponent(term)}` : "/blog/")
    }

    const debouncedSearch = useDebouncedCallback(search, DEBOUNCE_MS)

    const searchNow = (value: string) => {
        debouncedSearch.cancel()
        setQuery(value)
        search(value)
    }

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault()
        searchNow(query)
    }

    return (
        <form role="search" onSubmit={handleSubmit} className="w-full max-w-2xl relative group">
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-gray-500">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
            </div>
            <input
                type="text"
                inputMode="search"
                enterKeyHint="search"
                aria-label="Search blog posts"
                value={query}
                onChange={(e) => {
                    setQuery(e.target.value)
                    debouncedSearch.run(e.target.value)
                }}
                placeholder="Search for Scams..."
                className="w-full bg-[#E5E7EB] text-gray-900 px-14 py-4 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA500]/20 transition-all placeholder:text-gray-500 shadow-xl"
            />
            {query && (
                <button
                    type="button"
                    onClick={() => searchNow("")}
                    aria-label="Clear search"
                    className="absolute inset-y-0 right-2 flex w-11 items-center justify-center text-gray-600 hover:text-gray-900"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            )}
        </form>
    )
}
