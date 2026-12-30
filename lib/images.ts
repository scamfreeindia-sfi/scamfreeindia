import cmsImages from "./cms-images.json"

export const BLOG_FALLBACK_IMAGE =
    "https://images.unsplash.com/photo-1563986768609-322da13575f3?q=75&w=1200&auto=format&fit=crop"

/**
 * URL for an image path stored in the CMS. Prefers the WebP copy made at build
 * time (scripts/optimize-images.mjs) and falls back to the original upload.
 * "card" (640px wide) exists for blog covers only.
 */
export function cmsImageUrl(imagePath: string, backendUrl: string, size: "full" | "card" = "full"): string {
    if (imagePath.startsWith("http") || imagePath.startsWith("/cms/")) return imagePath
    const cleanPath = imagePath.replace(/^\/+/, "")
    const optimized = (cmsImages as Record<string, string>)[cleanPath]
    if (!optimized) return `${backendUrl}/${cleanPath}`
    return size === "card" ? optimized.replace(/\.webp$/, "-card.webp") : optimized
}
