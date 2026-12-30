"use client"

import { useState, useEffect } from "react"
import BlogCard from "../components/BlogCard"
import { BlogGridSkeleton } from "../components/Skeletons"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://scamfreeind.in"
const ALL_POSTS = "All Posts"

interface BlogPost {
    id: number
    title: string
    slug: string
    category?: string
    category_name?: string
}

export interface PaginationData {
    data: BlogPost[]
    last_page: number
}

interface BlogListProps {
    initialData: PaginationData
}

// Pages already loaded in this visit, so going back is instant.
const responseCache = new Map<string, PaginationData>()

async function loadBlogs(url: string, signal: AbortSignal): Promise<PaginationData> {
    const cached = responseCache.get(url)
    if (cached) return cached

    const res = await fetch(url, { headers: { Accept: "application/json" }, signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    if (!json.success || !Array.isArray(json.data?.data)) throw new Error("Unexpected blog response")

    responseCache.set(url, json.data)
    return json.data
}

const categoryOf = (post: BlogPost) => post.category || post.category_name || "Awareness"

function pageHref(page: number, search: string) {
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (page > 1) params.set("page", String(page))
    const query = params.toString()
    return query ? `/blog?${query}` : "/blog"
}

function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
    return (
        <div role="status" className="text-center py-20 px-6 bg-brand-card border border-brand-border rounded-3xl">
            <svg className="w-16 h-16 mx-auto mb-4 text-brand-blue opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l4 4v10a2 2 0 01-2 2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M14 2v6h6" />
            </svg>
            <h3 className="text-xl font-bold mb-2 break-words">{title}</h3>
            <p className="text-brand-secondary max-w-md mx-auto">{text}</p>
            {children && <div className="mt-6">{children}</div>}
        </div>
    )
}

const actionClass =
    "inline-flex px-6 py-3 rounded-xl font-bold border border-brand-border text-brand-primary hover:border-brand-blue hover:text-brand-blue transition-all"

export default function BlogList({ initialData }: BlogListProps) {
    const searchParams = useSearchParams()
    const [selectedCategory, setSelectedCategory] = useState(ALL_POSTS)
    const [result, setResult] = useState<{ url: string; data: PaginationData | null } | null>(null)

    const currentPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1)
    const searchQuery = (searchParams.get("search") || "").trim()

    // The first page is part of the static HTML; everything else is fetched.
    let url: string | null = null
    if (searchQuery || currentPage > 1) {
        const params = new URLSearchParams({ page: String(currentPage) })
        if (searchQuery) params.set("search", searchQuery)
        url = `${API_URL}/api/blogs?${params}`
    }

    const settled = result?.url === url ? result : null

    useEffect(() => {
        if (!url || settled) return
        // Aborting drops responses of searches the visitor has already moved on from.
        const controller = new AbortController()
        loadBlogs(url, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) setResult({ url, data })
            })
            .catch((error) => {
                if (controller.signal.aborted) return
                console.error("Error fetching blogs:", error)
                setResult({ url, data: null })
            })
        return () => controller.abort()
    }, [url, settled])

    const data = url ? settled?.data ?? null : initialData
    const loading = url !== null && !settled
    const failed = url !== null && settled !== null && settled.data === null

    const posts = data?.data ?? []
    const categories = [ALL_POSTS, ...new Set(posts.map(categoryOf))]
    const activeCategory = categories.includes(selectedCategory) ? selectedCategory : ALL_POSTS
    const filteredPosts = activeCategory === ALL_POSTS ? posts : posts.filter((post) => categoryOf(post) === activeCategory)
    const lastPage = data?.last_page ?? 1

    const heading = searchQuery
        ? `Results for “${searchQuery}”`
        : activeCategory === ALL_POSTS
            ? "All Scam Awareness"
            : activeCategory

    return (
        <section className="px-6 md:px-16 pb-24" aria-busy={loading}>
            <div className="max-w-7xl mx-auto">
                {/* Filters (the row keeps its height while loading) */}
                <div className="flex min-h-[42px] flex-wrap justify-center gap-3 mb-16">
                    {posts.length > 0 && categories.map((tag) => (
                        <button
                            key={tag}
                            onClick={() => setSelectedCategory(tag)}
                            aria-pressed={activeCategory === tag}
                            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 border ${activeCategory === tag
                                ? "bg-[#FFA500] border-[#FFA500] text-white shadow-xl shadow-[#FFA500]/20"
                                : "bg-[#111111] border-white/10 text-gray-400 hover:border-white/30 hover:text-white"
                                }`}
                        >
                            {tag}
                        </button>
                    ))}
                </div>

                <div className="mb-10">
                    <h2 className="text-3xl md:text-4xl font-black text-[#FFA500] tracking-tight break-words">
                        {heading}
                    </h2>
                </div>

                {loading ? (
                    <BlogGridSkeleton />
                ) : failed ? (
                    <EmptyState title="We couldn’t load the articles" text="Please check your connection and try again.">
                        <button type="button" onClick={() => setResult(null)} className={actionClass}>Try again</button>
                    </EmptyState>
                ) : posts.length === 0 && (searchQuery || currentPage > 1) ? (
                    <EmptyState
                        title={searchQuery ? `No articles found for “${searchQuery}”` : "There is nothing on this page"}
                        text={searchQuery ? "Try a shorter or different word, for example “broker” or “telegram”." : "Go back to the first page to see all articles."}
                    >
                        <Link href="/blog" scroll={false} className={actionClass}>
                            {searchQuery ? "Clear search" : "Show all articles"}
                        </Link>
                    </EmptyState>
                ) : posts.length === 0 ? (
                    <EmptyState
                        title="No posts available yet"
                        text="We're currently updating our knowledge center with new security insights. Check back soon for the latest updates."
                    />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-x-10 md:gap-y-12">
                        {filteredPosts.map((post, idx) => (
                            <BlogCard key={post.slug} {...post} isPriority={idx < 3} />
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {posts.length > 0 && lastPage > 1 && (
                    <nav aria-label="Blog pages" className="flex flex-wrap justify-center items-center gap-4 mt-16">
                        {currentPage > 1 && (
                            <Link href={pageHref(currentPage - 1, searchQuery)} className={actionClass}>Previous</Link>
                        )}
                        <span className="text-brand-secondary font-medium">
                            Page {currentPage} of {lastPage}
                        </span>
                        {currentPage < lastPage && (
                            <Link href={pageHref(currentPage + 1, searchQuery)} className={actionClass}>Next</Link>
                        )}
                    </nav>
                )}
            </div>
        </section>
    )
}
