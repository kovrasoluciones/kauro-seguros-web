import { useCallback, useEffect, useRef, useState } from 'react'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { useAppRoute } from './hooks/useAppRoute'
import { authService } from './services/authService'
import { clearSession, loadSession, saveSession } from './services/sessionStorage'
import type { AuthSession } from './types/auth'

function App() {
    const [session, setSession] = useState<AuthSession | null>(() => loadSession())
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const isLoggingOutRef = useRef(false)
    const { route, navigate } = useAppRoute()

    useEffect(() => {
        if (session !== null && route !== '/dashboard') {
            navigate('/dashboard', { replace: true })
        } else if (session === null && route === '/dashboard') {
            navigate('/login', { replace: true })
        }
    }, [session, route, navigate])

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
        return (
            <DashboardPage
                session={session}
                onLogout={handleLogout}
                isLoggingOut={isLoggingOut}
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
