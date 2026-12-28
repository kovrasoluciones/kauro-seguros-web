import { useCallback, useEffect, useState } from 'react'

export type AppRoute = '/login' | '/dashboard' | '/seguridad' | '/recuperar-contrasena'

export interface NavigateOptions {
    replace?: boolean
}

export function normalizeRoute(pathname: string): AppRoute {
    if (pathname === '/dashboard') {
        return '/dashboard'
    }
    if (pathname === '/seguridad') {
        return '/seguridad'
    }
    if (pathname === '/recuperar-contrasena') {
        return '/recuperar-contrasena'
    }
    return '/login'
}

export function useAppRoute() {
    const [route, setRoute] = useState<AppRoute>(() => normalizeRoute(window.location.pathname))
    useEffect(() => {
        const handlePopState = () => {
            setRoute(normalizeRoute(window.location.pathname))
        }
        window.addEventListener('popstate', handlePopState)
        return () => {
            window.removeEventListener('popstate', handlePopState)
        }
    }, [])

    const navigate = useCallback((nextRoute: AppRoute, options?: NavigateOptions) => {
        if (window.location.pathname !== nextRoute) {
            if (options?.replace) {
                window.history.replaceState(null, '', nextRoute)
            } else {
                window.history.pushState(null, '', nextRoute)
            }
        }
        setRoute(nextRoute)
    }, [])
    return { route, navigate }
}
