import { useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { BrandMark } from '../../components/BrandMark'
import { PasswordInput } from '../../components/PasswordInput'
import { useDeferredFocus } from '../../hooks/useDeferredFocus'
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
    notice?: string | null
    onDismissNotice?: () => void
}

export function LoginPage({
    onLoginSuccess,
    onNavigateForgotPassword,
    service = authService,
    notice,
    onDismissNotice,
}: LoginPageProps) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [rememberMe, setRememberMe] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({})
    const [authError, setAuthError] = useState<string | null>(null)
    const emailInputRef = useRef<HTMLInputElement>(null)
    const passwordInputRef = useRef<HTMLInputElement>(null)
    const { scheduleFocus } = useDeferredFocus(isSubmitting)
    const handleEmailChange = (value: string) => {
        setEmail(value)
        if (fieldErrors.email) {
            setFieldErrors((prev) => ({ ...prev, email: undefined }))
        }
        if (authError) {
            setAuthError(null)
        }
        if (notice) {
            onDismissNotice?.()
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
        if (notice) {
            onDismissNotice?.()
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
        if (notice) {
            onDismissNotice?.()
        }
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
                            scheduleFocus(emailInputRef.current)
                        } else if (mappedErrors.password) {
                            scheduleFocus(passwordInputRef.current)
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
                    {notice && !authError && (
                        <div className="auth-info-box" role="status" aria-live="polite">
                            {notice}
                        </div>
                    )}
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
                            <PasswordInput
                                ref={passwordInputRef}
                                id="login-password"
                                name="password"
                                autoComplete="current-password"
                                placeholder="Introduce tu contraseña"
                                value={password}
                                onChange={handlePasswordChange}
                                disabled={isSubmitting}
                                invalid={Boolean(fieldErrors.password)}
                                describedBy={fieldErrors.password ? 'login-password-error' : undefined}
                            />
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
