"use client"

import dynamic from "next/dynamic"

// Fixed-position widget: loading it after hydration cannot shift the layout.
const LazyChatbot = dynamic(() => import("./Chatbot"), { ssr: false })

export default LazyChatbot
