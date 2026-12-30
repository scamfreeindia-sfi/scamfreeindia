import Header from "../components/Header"
import BlogList from "./BlogList"
import BlogSearch from "./BlogSearch"
import { Metadata } from "next"
import { BLOG_POSTS } from "./data"
import { getBlogPage, toCardPost } from "@/lib/blogs"
import { BlogGridSkeleton } from "../components/Skeletons"
import Footer from "../components/Footer"
import { Suspense } from "react"

export const metadata: Metadata = {
    title: "Blog & Awareness | Stay Scam-Free Today",
    description: "Read latest scam alerts, security guides, and online fraud insights from the expert team at ScamFreeIndia. Stay informed, stay safe.",
}

async function BlogContent() {
    const page = await getBlogPage(1)
    const usePage = page && page.data.length > 0
    const posts = usePage ? page.data : BLOG_POSTS

    return (
        <BlogList
            initialData={{
                data: posts.map(toCardPost),
                last_page: usePage ? page.last_page : 1,
            }}
        />
    )
}

export default function BlogPage() {

    return (
        <div className="bg-brand-bg text-brand-primary min-h-screen relative font-sans selection:bg-brand-blue/30 selection:text-brand-primary pt-24 pb-12">
            <Header />
            <section className="px-6 md:px-16 pt-12 pb-12">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col items-center text-center space-y-8">
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight max-w-3xl text-white">
                            Latest Blogs & <span className="text-[#FFA500]">Updates!</span>
                        </h1>

                        <Suspense fallback={<div className="h-14 w-full max-w-2xl bg-white/5 animate-pulse rounded-xl" />}>
                            <BlogSearch />
                        </Suspense>
                    </div>
                </div>
            </section>

            {/* Blog Grid with Client-Side Interaction */}
            <Suspense fallback={
                <div className="px-6 md:px-16 pb-24">
                    <div className="max-w-7xl mx-auto pt-[186px]">
                        <BlogGridSkeleton />
                    </div>
                </div>
            }>
                <BlogContent />
            </Suspense>

            <Footer />
        </div>
    )
}
