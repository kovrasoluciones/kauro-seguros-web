import { useCallback, useEffect, useRef, useState } from 'react'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { SecurityPage } from './features/security/SecurityPage'
import { useAppRoute } from './hooks/useAppRoute'
import { authService } from './services/authService'
import { httpClient } from './services/httpClient'
import {
    clearSession,
    loadSession,
    loadSessionMetadata,
    saveSession,
    setAuthToken,
} from './services/sessionStorage'
import type { AuthSession, StoredSessionMetadata } from './types/auth'
import { canAccessSecurityModule } from './utils/jwt'
import './App.css'

function App() {
    const [session, setSession] = useState<AuthSession | null>(() => loadSession())
    const [pendingRestoreMetadata, setPendingRestoreMetadata] =
        useState<StoredSessionMetadata | null>(() =>
            loadSession() === null ? loadSessionMetadata() : null,
        )
    const isRestoringSession = pendingRestoreMetadata !== null
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const [sessionNotice, setSessionNotice] = useState<string | null>(null)
    const isLoggingOutRef = useRef(false)
    const { route, navigate } = useAppRoute()
    const canAccessSecurity = session !== null && canAccessSecurityModule(session.token)

    useEffect(() => {
        const unregisterUnauthorized = httpClient.setUnauthorizedHandler(() => {
            const hadActiveSession = loadSession() !== null && !isLoggingOutRef.current
            clearSession()
            setSession(null)
            if (hadActiveSession) {
                setSessionNotice('Tu sesión ha expirado. Vuelve a iniciar sesión.')
            }
            navigate('/login', { replace: true })
        })
        const unregisterRefresh = httpClient.setRefreshHandler(async () => {
            const sessionAtStart = loadSession()
            if (isLoggingOutRef.current || sessionAtStart === null) {
                return null
            }
            const newToken = await authService.refreshToken()
            if (isLoggingOutRef.current || loadSession() !== sessionAtStart) {
                return null
            }
            setAuthToken(newToken)
            setSession((prev) => (prev ? { ...prev, token: newToken } : prev))
            return newToken
        })
        return () => {
            unregisterUnauthorized()
            unregisterRefresh()
        }
    }, [navigate])

    useEffect(() => {
        if (pendingRestoreMetadata === null) {
            return
        }

        let cancelled = false
        authService
            .refreshToken()
            .then((token) => {
                if (cancelled) {
                    return
                }
                const restoredSession: AuthSession = {
                    token,
                    user: pendingRestoreMetadata.user,
                    rememberMe: pendingRestoreMetadata.rememberMe,
                    authenticatedAt: pendingRestoreMetadata.authenticatedAt,
                }
                saveSession(restoredSession)
                setSession(restoredSession)
            })
            .catch(() => {
                if (cancelled) {
                    return
                }
                clearSession()
                setSession(null)
                setSessionNotice('Tu sesión ha expirado. Vuelve a iniciar sesión.')
                navigate('/login', { replace: true })
            })
            .finally(() => {
                if (!cancelled) {
                    setPendingRestoreMetadata(null)
                }
            })

        return () => {
            cancelled = true
        }
    }, [pendingRestoreMetadata, navigate])

    useEffect(() => {
        if (isRestoringSession) {
            return
        }
        if (session === null) {
            if (route === '/dashboard' || route === '/seguridad') {
                navigate('/login', { replace: true })
            }
            return
        }

        if (route === '/seguridad' && !canAccessSecurity) {
            navigate('/dashboard', { replace: true })
        } else if (route !== '/dashboard' && route !== '/seguridad') {
            navigate('/dashboard', { replace: true })
        }
    }, [isRestoringSession, session, route, canAccessSecurity, navigate])

    const handleLoginSuccess = useCallback(
        (newSession: AuthSession) => {
            saveSession(newSession)
            setSession(newSession)
            setSessionNotice(null)
            navigate('/dashboard')
        },
        [navigate],
    )

    const handleLogout = useCallback(async () => {
        if (isLoggingOutRef.current) {
            return
        }
        isLoggingOutRef.current = true
        setIsLoggingOut(true)
        try {
            await authService.logout()
        } finally {
            clearSession()
            setSession(null)
            setSessionNotice(null)
            setIsLoggingOut(false)
            isLoggingOutRef.current = false
            navigate('/login', { replace: true })
        }
    }, [navigate])

    if (isRestoringSession) {
        return (
            <main className="session-restore-shell" aria-busy="true">
                <div className="session-restore-card" role="status" aria-live="polite">
                    <span className="session-restore-spinner" aria-hidden="true" />
                    <p className="session-restore-text">Restaurando sesión...</p>
                </div>
            </main>
        )
    }

    if (session !== null) {
        if (route === '/seguridad' && canAccessSecurity) {
            return (
                <SecurityPage
                    session={session}
                    onBackToDashboard={() => navigate('/dashboard')}
                    onLogout={() => { void handleLogout() }}
                    isLoggingOut={isLoggingOut}
                />
            )
        }

        return (
            <DashboardPage
                session={session}
                onLogout={() => { void handleLogout() }}
                isLoggingOut={isLoggingOut}
                canAccessSecurity={canAccessSecurity}
                onNavigateSecurity={() => navigate('/seguridad')}
            />
        )
    }

    if (route === '/recuperar-contrasena') {
        return <ForgotPasswordPage onBackToLogin={() => navigate('/login')} />
    }

    return (
        <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigateForgotPassword={() => {
                setSessionNotice(null)
                navigate('/recuperar-contrasena')
            }}
            notice={sessionNotice}
            onDismissNotice={() => setSessionNotice(null)}
        />
    )
}

export default App
