import { useEffect, useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { BrandMark } from '../../components/BrandMark'
import { authService } from '../../services/authService'
import { AuthError } from '../../types/auth'
import type { AuthService, AuthSession } from '../../types/auth'
import { mapApiViolations } from '../../utils/violationMapper'
import { hasLoginFormErrors, validateLoginForm } from './loginValidation'
import type { LoginFormErrors } from './loginValidation'
import '../../styles/forms.css'
import './LoginPage.css'

const LOGIN_VIOLATION_FIELDS: Readonly<Record<string, keyof LoginFormErrors>> = {
    emailDUsuario: 'email',
    passwordDUsuario: 'password',
}

export interface LoginPageProps {
    onLoginSuccess: (session: AuthSession) => void
    onNavigateForgotPassword: () => void
    service?: AuthService
}

export function LoginPage({
    onLoginSuccess,
    onNavigateForgotPassword,
    service = authService,
}: LoginPageProps) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [rememberMe, setRememberMe] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({})
    const [authError, setAuthError] = useState<string | null>(null)
    const emailInputRef = useRef<HTMLInputElement>(null)
    const passwordInputRef = useRef<HTMLInputElement>(null)
    const pendingFocusRef = useRef<HTMLInputElement | null>(null)

    useEffect(() => {
        if (!isSubmitting && pendingFocusRef.current) {
            pendingFocusRef.current.focus()
            pendingFocusRef.current = null
        }
    }, [isSubmitting])
    const handleEmailChange = (value: string) => {
        setEmail(value)
        if (fieldErrors.email) {
            setFieldErrors((prev) => ({ ...prev, email: undefined }))
        }
        if (authError) {
            setAuthError(null)
        }
    }

    const handlePasswordChange = (value: string) => {
        setPassword(value)
        if (fieldErrors.password) {
            setFieldErrors((prev) => ({ ...prev, password: undefined }))
        }
        if (authError) {
            setAuthError(null)
        }
    }

    const handleForgotPasswordClick = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        onNavigateForgotPassword()
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSubmitting) {
            return
        }
        setAuthError(null)
        const validationErrors = validateLoginForm(email, password)
        setFieldErrors(validationErrors)
        if (hasLoginFormErrors(validationErrors)) {
            if (validationErrors.email) {
                emailInputRef.current?.focus()
            } else if (validationErrors.password) {
                passwordInputRef.current?.focus()
            }
            return
        }
        setIsSubmitting(true)
        try {
            const session = await service.login({
                email,
                password,
                rememberMe,
            })
            onLoginSuccess(session)
        } catch (error) {
            if (error instanceof AuthError) {
                if (error.violations.length > 0) {
                    const { fieldErrors: mappedErrors, unmappedMessages } = mapApiViolations(
                        error.violations,
                        LOGIN_VIOLATION_FIELDS,
                    )
                    if (hasLoginFormErrors(mappedErrors)) {
                        setFieldErrors(mappedErrors)
                        if (mappedErrors.email) {
                            pendingFocusRef.current = emailInputRef.current
                        } else if (mappedErrors.password) {
                            pendingFocusRef.current = passwordInputRef.current
                        }
                        setAuthError(unmappedMessages.length > 0 ? unmappedMessages.join(' ') : null)
                    } else {
                        setAuthError(
                            unmappedMessages.length > 0 ? unmappedMessages.join(' ') : error.message,
                        )
                    }
                } else {
                    setAuthError(error.message)
                }
            } else {
                setAuthError('No se pudo iniciar sesión en este momento. Inténtalo de nuevo.')
            }
        } finally {
            setIsSubmitting(false)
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
                    <h2 className="auth-brand-title">Tu protección, siempre bajo control</h2>
                    <p className="auth-brand-description">
                        Accede a tu área privada para consultar tus pólizas, gestionar siniestros y mantener tus datos actualizados de forma sencilla y segura.
                    </p>
                    <ul className="auth-highlights">
                        <li>Consulta centralizada de coberturas y recibos</li>
                        <li>Seguimiento ágil de trámites y asistencia</li>
                        <li>Acceso preparado para escritorio y móvil</li>
                    </ul>
                </div>
            </section>
            <section className="auth-form-panel" aria-labelledby="login-heading">
                <div className="auth-card">
                    <div className="auth-mobile-brand" aria-hidden="true">
                        <BrandMark size={32} fillOpacity={0.14} />
                        <span className="brand-name">Kauro Seguros</span>
                    </div>
                    <header className="auth-header">
                        <h1 id="login-heading">Iniciar sesión</h1>
                        <p className="auth-subtitle">
                            Introduce tu correo electrónico y tu contraseña para acceder.
                        </p>
                    </header>
                    {authError && (
                        <div className="auth-alert" role="alert" aria-live="assertive">
                            {authError}
                        </div>
                    )}
                    <form className="auth-form" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
                        <div className="form-field">
                            <label htmlFor="login-email">Correo electrónico</label>
                            <input ref={emailInputRef} id="login-email" name="email" type="email" autoComplete="email" placeholder="usuario@kauroseguros.es" value={email} onChange={(event) => handleEmailChange(event.target.value)} disabled={isSubmitting} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'login-email-error' : undefined} className={fieldErrors.email ? 'input-error' : undefined} />
                            {fieldErrors.email && (
                                <p id="login-email-error" className="field-error" role="alert">
                                    {fieldErrors.email}
                                </p>
                            )}
                        </div>
                        <div className="form-field">
                            <label htmlFor="login-password">Contraseña</label>
                            <div className="password-wrapper">
                                <input ref={passwordInputRef} id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Introduce tu contraseña" value={password} onChange={(event) => handlePasswordChange(event.target.value)} disabled={isSubmitting} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? 'login-password-error' : undefined} className={fieldErrors.password ? 'input-error' : undefined} />
                                <button type="button" className="password-toggle" onClick={() => setShowPassword((prev) => !prev)} disabled={isSubmitting} aria-pressed={showPassword} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                                    {showPassword ? (
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.77 21.77 0 0 1-2.16 3.19" />
                                            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                                            <line x1="1" y1="1" x2="23" y2="23" />
                                        </svg>
                                    ) : (
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                            <circle cx="12" cy="12" r="3" />
                                        </svg>
                                    )}
                                    <span>{showPassword ? 'Ocultar' : 'Mostrar'}</span>
                                </button>
                            </div>
                            {fieldErrors.password && (
                                <p id="login-password-error" className="field-error" role="alert">
                                    {fieldErrors.password}
                                </p>
                            )}
                        </div>
                        <div className="auth-options">
                            <label className="checkbox-field" htmlFor="login-remember">
                                <input id="login-remember" name="rememberMe" type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} disabled={isSubmitting} />
                                <span>Recordarme</span>
                            </label>
                            <a href="/recuperar-contrasena" className="auth-link" onClick={handleForgotPasswordClick}>
                                ¿Olvidaste tu contraseña?
                            </a>
                        </div>
                        <button type="submit" className="auth-submit" disabled={isSubmitting} aria-busy={isSubmitting}>
                            {isSubmitting && <span className="spinner" aria-hidden="true" />}
                            <span>{isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}</span>
                        </button>
                    </form>
                </div>
            </section>
        </main>
    )
}
