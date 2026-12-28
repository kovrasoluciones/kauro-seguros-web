import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { normalizeRoute, useAppRoute } from './useAppRoute'

describe('useAppRoute', () => {
    beforeEach(() => {
        window.history.replaceState(null, '', '/login')
    })

    it('normaliza rutas conocidas y redirige rutas desconocidas a /login', () => {
        expect(normalizeRoute('/login')).toBe('/login')
        expect(normalizeRoute('/dashboard')).toBe('/dashboard')
        expect(normalizeRoute('/recuperar-contrasena')).toBe('/recuperar-contrasena')
        expect(normalizeRoute('/seguridad')).toBe('/seguridad')
        expect(normalizeRoute('/')).toBe('/login')
        expect(normalizeRoute('/ruta-inexistente')).toBe('/login')
    })

    it('resuelve la ruta inicial tras una recarga directa en /recuperar-contrasena', () => {
        window.history.replaceState(null, '', '/recuperar-contrasena')

        const { result } = renderHook(() => useAppRoute())
        expect(result.current.route).toBe('/recuperar-contrasena')
    })

    it('navega usando pushState y replaceState y reacciona a popstate', () => {
        const { result } = renderHook(() => useAppRoute())
        expect(result.current.route).toBe('/login')

        act(() => {
            result.current.navigate('/dashboard')
        })
        expect(result.current.route).toBe('/dashboard')
        expect(window.location.pathname).toBe('/dashboard')

        act(() => {
            result.current.navigate('/seguridad', { replace: true })
        })
        expect(result.current.route).toBe('/seguridad')
        expect(window.location.pathname).toBe('/seguridad')

        act(() => {
            window.history.pushState(null, '', '/recuperar-contrasena')
            window.dispatchEvent(new PopStateEvent('popstate'))
        })
        expect(result.current.route).toBe('/recuperar-contrasena')
    })
})
