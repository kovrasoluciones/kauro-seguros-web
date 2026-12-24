import type { MouseEvent } from 'react'
import './LoginPage.css'

export interface ForgotPasswordPageProps {
    onBackToLogin: () => void
}

export function ForgotPasswordPage({ onBackToLogin }: ForgotPasswordPageProps) {
    const handleBackClick = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        onBackToLogin()
    }

    return (
        <main className="auth-shell">
            <section className="auth-brand-panel" aria-label="Kauro Seguros">
                <div className="auth-brand-content">
                    <div className="brand-lockup">
                        <svg
                            className="brand-mark" viewBox="0 0 40 40" width="40" height="40" fill="none" aria-hidden="true">
                            <path d="M20 3L6 8.6V18.8C6 27.6 12 34.4 20 37C28 34.4 34 27.6 34 18.8V8.6L20 3Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
                            <path d="M14.5 20.5L18.2 24.2L26 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="brand-name">Kauro Seguros</span>
                    </div>
                    <h2 className="auth-brand-title">Recuperación de acceso</h2>
                    <p className="auth-brand-description">
                        Estamos preparando el flujo completo para que puedas restablecer tu contraseña de forma autónoma y segura.
                    </p>
                </div>
            </section>
            <section className="auth-form-panel" aria-labelledby="forgot-heading">
                <div className="auth-card">
                    <div className="auth-mobile-brand" aria-hidden="true">
                        <svg className="brand-mark" viewBox="0 0 40 40" width="32" height="32" fill="none">
                            <path d="M20 3L6 8.6V18.8C6 27.6 12 34.4 20 37C28 34.4 34 27.6 34 18.8V8.6L20 3Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
                            <path d="M14.5 20.5L18.2 24.2L26 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="brand-name">Kauro Seguros</span>
                    </div>
                    <header className="auth-header">
                        <h1 id="forgot-heading">Recuperar contraseña</h1>
                        <p className="auth-subtitle">
                            Esta vista es provisional mientras se integra el servicio de restablecimiento.
                        </p>
                    </header>
                    <div className="auth-info-box" role="status">
                        El flujo completo de recuperación de contraseña estará disponible en una próxima iteración. Mientras tanto, puedes volver al inicio de sesión para acceder con las credenciales de demostración.
                    </div>
                    <a href="/login" className="auth-submit" onClick={handleBackClick}>
                        Volver al inicio de sesión
                    </a>
                </div>
            </section>
        </main>
    )
}
