import { useCallback, useEffect, useRef, useState } from 'react'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { SecurityPage } from './features/security/SecurityPage'
import { useAppRoute } from './hooks/useAppRoute'
import { authService } from './services/authService'
import { httpClient } from './services/httpClient'
import { clearSession, loadSession, saveSession } from './services/sessionStorage'
import type { AuthSession } from './types/auth'
import { canAccessSecurityModule } from './utils/jwt'

function App() {
    const [session, setSession] = useState<AuthSession | null>(() => loadSession())
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const isLoggingOutRef = useRef(false)
    const { route, navigate } = useAppRoute()
    const canAccessSecurity = session !== null && canAccessSecurityModule(session.token)

    useEffect(() => {
        return httpClient.setUnauthorizedHandler(() => {
            clearSession()
            setSession(null)
            navigate('/login', { replace: true })
        })
    }, [navigate])

    useEffect(() => {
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
    }, [session, route, canAccessSecurity, navigate])

    const handleLoginSuccess = useCallback(
        (newSession: AuthSession) => {
            saveSession(newSession)
            setSession(newSession)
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
            setIsLoggingOut(false)
            isLoggingOutRef.current = false
            navigate('/login', { replace: true })
        }
    }, [navigate])

    if (session !== null) {
        if (route === '/seguridad' && canAccessSecurity) {
            return (
                <SecurityPage
                    session={session}
                    onBackToDashboard={() => navigate('/dashboard')}
                    onLogout={handleLogout}
                    isLoggingOut={isLoggingOut}
                />
            )
        }

        return (
            <DashboardPage
                session={session}
                onLogout={handleLogout}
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
            onNavigateForgotPassword={() => navigate('/recuperar-contrasena')}
        />
    )
}

export default App
