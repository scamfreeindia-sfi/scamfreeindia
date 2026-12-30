"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import type { LeadPopupProps } from "./LeadPopup"

const LeadPopup = dynamic(() => import("./LeadPopup"), { ssr: false })

/** Downloads the popup only when it is first opened. */
export default function LazyLeadPopup(props: LeadPopupProps) {
    const [wasOpened, setWasOpened] = useState(props.open)
    if (props.open && !wasOpened) setWasOpened(true)
    return wasOpened ? <LeadPopup {...props} /> : null
}

/** Homepage variant that opens by itself after 10 seconds. */
export function TimedLeadPopup() {
    const [open, setOpen] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setOpen(true), 10000)
        return () => clearTimeout(timer)
    }, [])

    return <LazyLeadPopup open={open} setOpen={setOpen} />
}
