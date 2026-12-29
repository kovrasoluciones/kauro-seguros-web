import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { usersService } from '../../services/usersService'
import { UserError } from '../../types/users'
import type { CreateUserResponseDto, UsersService } from '../../types/users'
import { mapApiViolations } from '../../utils/violationMapper'
import { hasUserFormErrors, validateUserForm } from './userValidation'
import type { UserFormErrors } from './userValidation'
import '../../styles/forms.css'

const USER_VIOLATION_FIELDS: Readonly<Record<string, keyof UserFormErrors>> = {
    emailDUsuario: 'email',
    nombreDUsuario: 'firstName',
    apellido1DUsuario: 'lastName1',
    apellido2DUsuario: 'lastName2',
    passwordDUsuario: 'password',
}

export interface CreateUserFormProps {
    token: string
    service?: UsersService
}

function buildCreatedUserFullName(user: CreateUserResponseDto): string {
    return [user.nombreDUsuario, user.apellido1DUsuario, user.apellido2DUsuario]
        .filter((part): part is string => typeof part === 'string' && part.trim() !== '')
        .join(' ')
}

export function CreateUserForm({ token, service = usersService }: CreateUserFormProps) {
    const [email, setEmail] = useState('')
    const [firstName, setFirstName] = useState('')
    const [lastName1, setLastName1] = useState('')
    const [lastName2, setLastName2] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const isSubmittingRef = useRef(false)
    const [fieldErrors, setFieldErrors] = useState<UserFormErrors>({})
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [createdUser, setCreatedUser] = useState<CreateUserResponseDto | null>(null)

    const emailInputRef = useRef<HTMLInputElement>(null)
    const firstNameInputRef = useRef<HTMLInputElement>(null)
    const lastName1InputRef = useRef<HTMLInputElement>(null)
    const lastName2InputRef = useRef<HTMLInputElement>(null)
    const passwordInputRef = useRef<HTMLInputElement>(null)
    const pendingFocusRef = useRef<HTMLInputElement | null>(null)

    useEffect(() => {
        if (!isSubmitting && pendingFocusRef.current) {
            pendingFocusRef.current.focus()
            pendingFocusRef.current = null
        }
    }, [isSubmitting])

    const clearFeedback = () => {
        if (submitError) {
            setSubmitError(null)
        }
        if (createdUser) {
            setCreatedUser(null)
        }
    }

    const handleFieldChange = (
        field: keyof UserFormErrors,
        setter: (value: string) => void,
        value: string,
    ) => {
        setter(value)
        if (fieldErrors[field]) {
            setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
        }
        clearFeedback()
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSubmittingRef.current) {
            return
        }
        setSubmitError(null)
        setCreatedUser(null)

        const input = { email, firstName, lastName1, lastName2, password }
        const validationErrors = validateUserForm(input)
        setFieldErrors(validationErrors)
        if (hasUserFormErrors(validationErrors)) {
            if (validationErrors.email) {
                emailInputRef.current?.focus()
            } else if (validationErrors.firstName) {
                firstNameInputRef.current?.focus()
            } else if (validationErrors.lastName1) {
                lastName1InputRef.current?.focus()
            } else if (validationErrors.lastName2) {
                lastName2InputRef.current?.focus()
            } else if (validationErrors.password) {
                passwordInputRef.current?.focus()
            }
            return
        }

        isSubmittingRef.current = true
        setIsSubmitting(true)
        try {
            const response = await service.createUser(input, token)
            setCreatedUser(response)
            setEmail('')
            setFirstName('')
            setLastName1('')
            setLastName2('')
            setPassword('')
            setShowPassword(false)
        } catch (error) {
            if (error instanceof UserError) {
                if (error.violations.length > 0) {
                    const { fieldErrors: mappedErrors, unmappedMessages } = mapApiViolations(
                        error.violations,
                        USER_VIOLATION_FIELDS,
                    )
                    if (hasUserFormErrors(mappedErrors)) {
                        setFieldErrors(mappedErrors)
                        if (mappedErrors.email) {
                            pendingFocusRef.current = emailInputRef.current
                        } else if (mappedErrors.firstName) {
                            pendingFocusRef.current = firstNameInputRef.current
                        } else if (mappedErrors.lastName1) {
                            pendingFocusRef.current = lastName1InputRef.current
                        } else if (mappedErrors.lastName2) {
                            pendingFocusRef.current = lastName2InputRef.current
                        } else if (mappedErrors.password) {
                            pendingFocusRef.current = passwordInputRef.current
                        }
                        setSubmitError(
                            unmappedMessages.length > 0 ? unmappedMessages.join(' ') : null,
                        )
                    } else {
                        setSubmitError(
                            unmappedMessages.length > 0 ? unmappedMessages.join(' ') : error.message,
                        )
                    }
                } else {
                    setSubmitError(error.message)
                }
            } else {
                setSubmitError('No se pudo crear el usuario en este momento. Inténtalo de nuevo.')
            }
        } finally {
            setIsSubmitting(false)
            isSubmittingRef.current = false
        }
    }

    return (
        <section className="security-card" aria-labelledby="create-user-heading">
            <header className="security-card-header">
                <h2 id="create-user-heading">Alta de usuario</h2>
                <p>
                    Registra una nueva cuenta con su contraseña inicial almacenada con hash BCrypt en el backend.
                </p>
            </header>
            {createdUser && (
                <div className="security-alert security-alert-success" role="status" aria-live="polite">
                    Usuario creado correctamente: <strong>{buildCreatedUserFullName(createdUser)}</strong> ({createdUser.emailDUsuario}).
                </div>
            )}
            {submitError && (
                <div className="security-alert security-alert-error" role="alert" aria-live="assertive">
                    {submitError}
                </div>
            )}
            <form className="security-form" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
                <div className="form-field">
                    <label htmlFor="user-email">Correo electrónico</label>
                    <input
                        ref={emailInputRef}
                        id="user-email"
                        name="emailDUsuario"
                        type="email"
                        autoComplete="email"
                        placeholder="usuario@kauroseguros.es"
                        value={email}
                        onChange={(event) => handleFieldChange('email', setEmail, event.target.value)}
                        disabled={isSubmitting}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'user-email-error' : undefined}
                        className={fieldErrors.email ? 'input-error' : undefined}
                    />
                    {fieldErrors.email && (
                        <p id="user-email-error" className="field-error" role="alert">
                            {fieldErrors.email}
                        </p>
                    )}
                </div>
                <div className="security-form-row">
                    <div className="form-field">
                        <label htmlFor="user-first-name">Nombre</label>
                        <input
                            ref={firstNameInputRef}
                            id="user-first-name"
                            name="nombreDUsuario"
                            type="text"
                            autoComplete="given-name"
                            placeholder="Ana"
                            value={firstName}
                            onChange={(event) =>
                                handleFieldChange('firstName', setFirstName, event.target.value)
                            }
                            disabled={isSubmitting}
                            aria-invalid={Boolean(fieldErrors.firstName)}
                            aria-describedby={fieldErrors.firstName ? 'user-first-name-error' : undefined}
                            className={fieldErrors.firstName ? 'input-error' : undefined}
                        />
                        {fieldErrors.firstName && (
                            <p id="user-first-name-error" className="field-error" role="alert">
                                {fieldErrors.firstName}
                            </p>
                        )}
                    </div>
                    <div className="form-field">
                        <label htmlFor="user-last-name-1">Primer apellido</label>
                        <input
                            ref={lastName1InputRef}
                            id="user-last-name-1"
                            name="apellido1DUsuario"
                            type="text"
                            autoComplete="family-name"
                            placeholder="López"
                            value={lastName1}
                            onChange={(event) =>
                                handleFieldChange('lastName1', setLastName1, event.target.value)
                            }
                            disabled={isSubmitting}
                            aria-invalid={Boolean(fieldErrors.lastName1)}
                            aria-describedby={fieldErrors.lastName1 ? 'user-last-name-1-error' : undefined}
                            className={fieldErrors.lastName1 ? 'input-error' : undefined}
                        />
                        {fieldErrors.lastName1 && (
                            <p id="user-last-name-1-error" className="field-error" role="alert">
                                {fieldErrors.lastName1}
                            </p>
                        )}
                    </div>
                </div>
                <div className="form-field">
                    <label htmlFor="user-last-name-2">Segundo apellido (opcional)</label>
                    <input
                        ref={lastName2InputRef}
                        id="user-last-name-2"
                        name="apellido2DUsuario"
                        type="text"
                        autoComplete="additional-name"
                        placeholder="García"
                        value={lastName2}
                        onChange={(event) =>
                            handleFieldChange('lastName2', setLastName2, event.target.value)
                        }
                        disabled={isSubmitting}
                        aria-invalid={Boolean(fieldErrors.lastName2)}
                        aria-describedby={fieldErrors.lastName2 ? 'user-last-name-2-error' : undefined}
                        className={fieldErrors.lastName2 ? 'input-error' : undefined}
                    />
                    {fieldErrors.lastName2 && (
                        <p id="user-last-name-2-error" className="field-error" role="alert">
                            {fieldErrors.lastName2}
                        </p>
                    )}
                </div>
                <div className="form-field">
                    <label htmlFor="user-password">Contraseña</label>
                    <div className="password-wrapper">
                        <input
                            ref={passwordInputRef}
                            id="user-password"
                            name="passwordDUsuario"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="Mínimo 8 caracteres"
                            value={password}
                            onChange={(event) =>
                                handleFieldChange('password', setPassword, event.target.value)
                            }
                            disabled={isSubmitting}
                            aria-invalid={Boolean(fieldErrors.password)}
                            aria-describedby={
                                fieldErrors.password
                                    ? 'user-password-hint user-password-error'
                                    : 'user-password-hint'
                            }
                            className={fieldErrors.password ? 'input-error' : undefined}
                        />
                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword((prev) => !prev)}
                            disabled={isSubmitting}
                            aria-pressed={showPassword}
                            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        >
                            {showPassword ? (
                                <svg
                                    viewBox="0 0 24 24"
                                    width="18"
                                    height="18"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.77 21.77 0 0 1-2.16 3.19" />
                                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                                    <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                            ) : (
                                <svg
                                    viewBox="0 0 24 24"
                                    width="18"
                                    height="18"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            )}
                            <span>{showPassword ? 'Ocultar' : 'Mostrar'}</span>
                        </button>
                    </div>
                    <p id="user-password-hint" className="security-field-hint">
                        Entre 8 y 72 caracteres. No se mostrará tras crear el usuario.
                    </p>
                    {fieldErrors.password && (
                        <p id="user-password-error" className="field-error" role="alert">
                            {fieldErrors.password}
                        </p>
                    )}
                </div>
                <div className="security-form-actions">
                    <button
                        type="submit"
                        className="security-submit"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                    >
                        {isSubmitting && <span className="spinner" aria-hidden="true" />}
                        <span>{isSubmitting ? 'Creando usuario...' : 'Crear usuario'}</span>
                    </button>
                </div>
            </form>
        </section>
    )
}
