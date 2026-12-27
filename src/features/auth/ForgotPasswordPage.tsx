import type { MouseEvent } from 'react'
import { BrandMark } from '../../components/BrandMark'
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
                        <BrandMark />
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
                        <BrandMark size={32} fillOpacity={0.14} />
                        <span className="brand-name">Kauro Seguros</span>
                    </div>
                    <header className="auth-header">
                        <h1 id="forgot-heading">Recuperar contraseña</h1>
                        <p className="auth-subtitle">
                            Esta vista es provisional mientras se integra el servicio de restablecimiento.
                        </p>
                    </header>
                    <div className="auth-info-box" role="status">
                        El flujo completo de recuperación de contraseña estará disponible en una próxima iteración. Mientras tanto, puedes volver al inicio de sesión para acceder con tu cuenta.
                    </div>
                    <a href="/login" className="auth-submit" onClick={handleBackClick}>
                        Volver al inicio de sesión
                    </a>
                </div>
            </section>
        </main>
    )
}
