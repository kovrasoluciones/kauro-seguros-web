import { useCallback, useEffect, useRef } from 'react'

export function useDeferredFocus<TElement extends HTMLElement = HTMLInputElement>(
    isDeferred: boolean,
) {
    const pendingElementRef = useRef<TElement | null>(null)

    useEffect(() => {
        if (!isDeferred && pendingElementRef.current) {
            pendingElementRef.current.focus()
            pendingElementRef.current = null
        }
    }, [isDeferred])

    const scheduleFocus = useCallback((element: TElement | null) => {
        pendingElementRef.current = element
    }, [])

    return { scheduleFocus }
}
