import { useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { BrandMark } from '../../components/BrandMark'
import { authService } from '../../services/authService'
import { AuthError } from '../../types/auth'
import type { AuthService } from '../../types/auth'
import { validateEmail } from './loginValidation'
import '../../styles/forms.css'
import './LoginPage.css'

export interface ForgotPasswordPageProps {
    onBackToLogin: () => void
    service?: AuthService
}

export function ForgotPasswordPage({
    onBackToLogin,
    service = authService,
}: ForgotPasswordPageProps) {
    const [email, setEmail] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const isSubmittingRef = useRef(false)
    const [emailError, setEmailError] = useState<string | null>(null)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [isSubmitted, setIsSubmitted] = useState(false)
    const emailInputRef = useRef<HTMLInputElement>(null)

    const handleBackClick = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        onBackToLogin()
    }

    const handleEmailChange = (value: string) => {
        setEmail(value)
        if (emailError) {
            setEmailError(null)
        }
        if (submitError) {
            setSubmitError(null)
        }
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSubmittingRef.current) {
            return
        }
        setSubmitError(null)

        const validationError = validateEmail(email)
        setEmailError(validationError ?? null)
        if (validationError) {
            emailInputRef.current?.focus()
            return
        }

        isSubmittingRef.current = true
        setIsSubmitting(true)
        try {
            await service.requestPasswordReset(email.trim().toLowerCase())
            setIsSubmitted(true)
        } catch (error) {
            if (error instanceof AuthError) {
                setSubmitError(error.message)
            } else {
                setSubmitError(
                    'No se pudo procesar la solicitud de recuperación en este momento. Inténtalo de nuevo.',
                )
            }
        } finally {
            setIsSubmitting(false)
            isSubmittingRef.current = false
        }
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
                        Introduce el correo electrónico asociado a tu cuenta para recibir instrucciones y volver a acceder de forma segura.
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
                            {isSubmitted
                                ? 'Revisa tu bandeja de entrada para continuar con el restablecimiento.'
                                : 'Introduce tu correo electrónico y te enviaremos instrucciones para restablecer tu contraseña.'}
                        </p>
                    </header>
                    {isSubmitted ? (
                        <>
                            <div className="auth-success-box" role="status" aria-live="polite">
                                Si existe una cuenta asociada a ese correo electrónico, recibirás en unos minutos las instrucciones para restablecer tu contraseña.
                            </div>
                            <a href="/login" className="auth-submit" onClick={handleBackClick}>
                                Volver al inicio de sesión
                            </a>
                        </>
                    ) : (
                        <>
                            {submitError && (
                                <div className="auth-alert" role="alert" aria-live="assertive">
                                    {submitError}
                                </div>
                            )}
                            <form className="auth-form" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
                                <div className="form-field">
                                    <label htmlFor="forgot-email">Correo electrónico</label>
                                    <input
                                        ref={emailInputRef}
                                        id="forgot-email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="usuario@kauroseguros.es"
                                        value={email}
                                        onChange={(event) => handleEmailChange(event.target.value)}
                                        disabled={isSubmitting}
                                        aria-invalid={Boolean(emailError)}
                                        aria-describedby={emailError ? 'forgot-email-error' : undefined}
                                        className={emailError ? 'input-error' : undefined}
                                    />
                                    {emailError && (
                                        <p id="forgot-email-error" className="field-error" role="alert">
                                            {emailError}
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    className="auth-submit"
                                    disabled={isSubmitting}
                                    aria-busy={isSubmitting}
                                >
                                    {isSubmitting && <span className="spinner" aria-hidden="true" />}
                                    <span>{isSubmitting ? 'Enviando solicitud...' : 'Enviar instrucciones'}</span>
                                </button>
                            </form>
                            <div className="auth-footer">
                                <a href="/login" className="auth-link" onClick={handleBackClick}>
                                    Volver al inicio de sesión
                                </a>
                            </div>
                        </>
                    )}
                </div>
            </section>
        </main>
    )
}
