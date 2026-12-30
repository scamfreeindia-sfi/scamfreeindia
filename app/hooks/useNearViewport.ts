import { useEffect, useRef, useState } from "react"

/** Becomes true (and stays true) once the element is close to being visible. */
export function useNearViewport<T extends Element>(rootMargin = "600px") {
    const ref = useRef<T>(null)
    const [isNear, setIsNear] = useState(false)

    useEffect(() => {
        const element = ref.current
        if (!element) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return
                setIsNear(true)
                observer.disconnect()
            },
            { rootMargin }
        )
        observer.observe(element)
        return () => observer.disconnect()
    }, [rootMargin])

    return [ref, isNear] as const
}
