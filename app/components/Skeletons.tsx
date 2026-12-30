const block = "animate-pulse motion-reduce:animate-none bg-white/5"

/** Same box model as BlogCard, so nothing moves when the real card arrives. */
export function BlogCardSkeleton() {
    return (
        <div aria-hidden="true" className="bg-[#111111] border border-white/5 rounded-2xl overflow-hidden flex flex-col h-full">
            <div className="p-4 pb-0">
                <div className={`aspect-video rounded-xl ${block}`} />
            </div>
            <div className="p-5 flex flex-col flex-1">
                <div className={`h-5 w-11/12 rounded ${block}`} />
                <div className={`mt-2 mb-4 h-5 w-2/3 rounded ${block}`} />
                <div className={`mt-auto h-4 w-24 rounded ${block}`} />
            </div>
        </div>
    )
}

export function BlogGridSkeleton({ count = 6 }: { count?: number }) {
    return (
        <div role="status" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-x-10 md:gap-y-12">
            <span className="sr-only">Loading articles…</span>
            {Array.from({ length: count }, (_, i) => (
                <BlogCardSkeleton key={i} />
            ))}
        </div>
    )
}

export function ExpertCardSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="flex min-h-[620px] w-[280px] shrink-0 flex-col items-center rounded-[2.5rem] border border-[#27272A]/70 bg-[#17181D] p-8 sm:min-h-[588px] sm:w-[320px]"
        >
            <div className={`mb-6 h-[140px] w-[140px] rounded-full ${block}`} />
            <div className={`mb-4 h-7 w-48 rounded ${block}`} />
            <div className={`mb-2 h-6 w-40 rounded-full ${block}`} />
            <div className={`mb-4 h-6 w-32 rounded-full ${block}`} />
            <div className={`mb-4 h-9 w-9 rounded-full ${block}`} />
            <div className={`h-10 w-44 rounded ${block}`} />
        </div>
    )
}

export function VideoCardSkeleton() {
    return (
        <div aria-hidden="true" className={`mx-auto aspect-[9/16] w-full max-w-[260px] rounded-[1.25rem] border border-white/5 ${block}`} />
    )
}

/** Light theme, used on /lawyer. */
export function LawyerCardSkeleton() {
    const light = "animate-pulse motion-reduce:animate-none bg-slate-200"
    return (
        <div aria-hidden="true" className="min-h-[500px] lg:min-h-[424px] rounded-[1.75rem] border border-slate-200 bg-white p-6">
            <div className={`mx-auto h-32 w-32 rounded-full ${light}`} />
            <div className={`mx-auto mt-5 h-7 w-44 rounded ${light}`} />
            <div className={`mx-auto mt-2 h-4 w-56 max-w-full rounded ${light}`} />
            <div className={`mx-auto mt-4 h-5 w-40 rounded-full ${light}`} />
            <div className={`mx-auto mt-5 h-10 w-24 rounded-full ${light}`} />
        </div>
    )
}
