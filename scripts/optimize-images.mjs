// Runs before `next build` (npm "prebuild" hook), or manually: npm run images
//
// The site is a static export, so next/image cannot optimize at request time.
// 1. Converts the PNG/JPEG files in public/ to WebP next to the original.
// 2. Downloads images uploaded to the CMS (blog covers, lawyer photos), stores
//    them as WebP in public/cms/ and records them in lib/cms-images.json.
//
// Anything missing from the manifest (e.g. a post published after the last
// build) is served from its original URL, so a failure here never breaks a build.
import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const publicDir = path.join(root, "public")
const cmsDir = path.join(publicDir, "cms")
const manifestPath = path.join(root, "lib", "cms-images.json")
const apiUrl = process.env.API_URL || "https://scamfreeind.in"

// Widths are about 2x the largest size each image is displayed at.
const LOCAL_IMAGES = [
    { file: "cheema.jpeg", width: 480 },
    { file: "gaurav.jpeg", width: 480 },
    { file: "gunjan.jpeg", width: 480 },
    { file: "jaskaran.jpeg", width: 480 },
    { file: "pardeep.png", width: 480 },
    { file: "image.png", width: 1600 },
    { file: "lawyer.png", width: 1000 },
    { file: "logo.png", width: 256 },
]

async function toWebp(sharp, input, { width }) {
    return sharp(input)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer()
}

async function convertLocal(sharp) {
    for (const { file, ...options } of LOCAL_IMAGES) {
        const source = path.join(publicDir, file)
        const target = source.replace(/\.\w+$/, ".webp")
        if (!existsSync(source)) continue
        if (existsSync(target) && (await stat(target)).mtimeMs >= (await stat(source)).mtimeMs) continue
        const before = (await stat(source)).size
        const output = await toWebp(sharp, source, options)
        await writeFile(target, output)
        console.log(`[images] ${file}: ${kb(before)} -> ${kb(output.length)}`)
    }
}

// Blog covers also get a small version for the cards.
const CARD_WIDTH = 640
const cardPath = (file) => file.replace(/\.webp$/, "-card.webp")

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`

async function getJson(url) {
    const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
    return res.json()
}

async function listCmsImages() {
    const jobs = new Map()
    const add = (value, prefix, width) => {
        if (typeof value !== "string" || !value || value.startsWith("http")) return
        jobs.set(`${prefix}${value.replace(/^\/+/, "")}`, width)
    }

    const first = await getJson(`${apiUrl}/api/blogs?page=1`)
    const pages = Array.from({ length: (first.data?.last_page ?? 1) - 1 }, (_, i) => i + 2)
    const rest = await Promise.all(pages.map((p) => getJson(`${apiUrl}/api/blogs?page=${p}`)))
    for (const page of [first, ...rest]) {
        for (const post of page.data?.data ?? []) add(post.featured_image, "", 1280)
    }

    const { lawyers = [] } = await getJson(`${apiUrl}/api/lawyer/list`)
    for (const lawyer of lawyers) add(lawyer.image, "storage/", 400)
    return jobs
}

async function convertCms(sharp) {
    const previous = JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}"))
    const jobs = [...(await listCmsImages())]
    const manifest = {}
    await mkdir(cmsDir, { recursive: true })

    const run = async ([source, width]) => {
        const known = previous[source]
        const isBlog = source.startsWith("storage/blogs/")
        const isDone = (file) => existsSync(path.join(publicDir, file))
        if (known && isDone(known) && (!isBlog || isDone(cardPath(known)))) {
            manifest[source] = known
            return
        }
        try {
            const res = await fetch(`${apiUrl}/${source}`, { signal: AbortSignal.timeout(30000) })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const input = Buffer.from(await res.arrayBuffer())
            const output = await toWebp(sharp, input, { width })
            const name = `${createHash("sha256").update(source).digest("hex").slice(0, 16)}.webp`
            await writeFile(path.join(cmsDir, name), output)
            if (isBlog) {
                await writeFile(path.join(cmsDir, cardPath(name)), await toWebp(sharp, input, { width: CARD_WIDTH }))
            }
            manifest[source] = `/cms/${name}`
            console.log(`[images] ${source}: ${kb(input.length)} -> ${kb(output.length)}`)
        } catch (error) {
            console.warn(`[images] skipped ${source}: ${error.message}`)
        }
    }

    // A few at a time, to stay gentle on the CMS server.
    const queue = [...jobs]
    await Promise.all(
        Array.from({ length: 4 }, async () => {
            while (queue.length) await run(queue.shift())
        })
    )

    const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)))
    await writeFile(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`)
}

try {
    const { default: sharp } = await import("sharp") // installed with Next.js
    await convertLocal(sharp)
    await convertCms(sharp)
} catch (error) {
    console.warn(`[images] optimization skipped, original images will be used: ${error.message}`)
}
