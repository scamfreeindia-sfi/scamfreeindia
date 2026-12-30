import { useCallback, useEffect, useRef } from "react"

/** Delays `callback` until `delay` ms have passed without another call. */
export function useDebouncedCallback<Args extends unknown[]>(
    callback: (...args: Args) => void,
    delay: number
) {
    const latest = useRef(callback)
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

    useEffect(() => {
        latest.current = callback
    })

    const cancel = useCallback(() => clearTimeout(timer.current), [])

    const run = useCallback(
        (...args: Args) => {
            clearTimeout(timer.current)
            timer.current = setTimeout(() => latest.current(...args), delay)
        },
        [delay]
    )

    useEffect(() => cancel, [cancel])

    return { run, cancel }
}
