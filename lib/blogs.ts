import { cache } from "react"
import { BLOG_POSTS } from "@/app/blog/data"

const API_URL = (process.env.API_URL || "https://scamfreeind.in").replace(/\/+$/, "")
const MAX_ATTEMPTS = 3

/* eslint-disable @typescript-eslint/no-explicit-any -- CMS posts and static posts have different shapes */

async function fetchJson(path: string): Promise<any | null> {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 3600 } })
            if (res.ok) return await res.json()
            if (res.status === 404) return null
            console.warn(`[blogs] ${path}: HTTP ${res.status} (attempt ${attempt}/${MAX_ATTEMPTS})`)
        } catch (error) {
            console.warn(`[blogs] ${path} failed (attempt ${attempt}/${MAX_ATTEMPTS})`, error)
        }
        if (attempt < MAX_ATTEMPTS) await new Promise((r) => setTimeout(r, attempt * 1000))
    }
    return null
}

/** One page of the CMS listing, including its pagination fields. */
export const getBlogPage = cache(async (page: number): Promise<any | null> => {
    const json = await fetchJson(`/api/blogs?page=${page}`)
    return json?.success && Array.isArray(json.data?.data) ? json.data : null
})

/** Every CMS post. The listing already contains the full article content. */
export const getApiPosts = cache(async (): Promise<any[]> => {
    const first = await getBlogPage(1)
    if (!first) return []
    const pages = Array.from({ length: (first.last_page || 1) - 1 }, (_, i) => i + 2)
    const rest = await Promise.all(pages.map((page) => getBlogPage(page)))
    return [first, ...rest].flatMap((page) => page?.data ?? [])
})

/** CMS posts plus the static posts that do not exist in the CMS. */
export const getAllPosts = cache(async (): Promise<any[]> => {
    const posts = await getApiPosts()
    const slugs = new Set(posts.map((post) => post.slug))
    return [...posts, ...BLOG_POSTS.filter((post) => !slugs.has(post.slug))]
})

/**
 * Looks the post up in the shared listing instead of making one request per
 * post (N+1). The single-post endpoint is only a fallback.
 */
export const getPost = cache(async (slug: string): Promise<any | null> => {
    const listed = (await getAllPosts()).find((post) => post.slug === slug)
    if (listed) return listed
    const json = await fetchJson(`/api/blogs/${slug}`)
    return json?.success ? json.data : null
})

/** Only what a card renders, so article bodies are not shipped to the browser. */
export function toCardPost(post: any) {
    return {
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt || post.summary || "",
        category: post.category || post.category_name || "",
        image: post.image || post.featured_image || post.image_url || post.thumbnail || post.img || "",
    }
}
