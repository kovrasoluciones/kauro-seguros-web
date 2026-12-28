import { useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { AppHeader } from '../../components/AppHeader'
import { rolesService } from '../../services/rolesService'
import type { AuthSession } from '../../types/auth'
import { RoleError } from '../../types/roles'
import type { CreateRoleResponseDto, RolesService } from '../../types/roles'
import { hasRoleFormErrors, validateRoleForm } from './roleValidation'
import type { RoleFormErrors } from './roleValidation'
import './SecurityPage.css'

export interface SecurityPageProps {
    session: AuthSession
    onBackToDashboard: () => void
    onLogout: () => void
    isLoggingOut?: boolean
    service?: RolesService
}

export function SecurityPage({
    session,
    onBackToDashboard,
    onLogout,
    isLoggingOut = false,
    service = rolesService,
}: SecurityPageProps) {
    const [code, setCode] = useState('')
    const [description, setDescription] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const isSubmittingRef = useRef(false)
    const [fieldErrors, setFieldErrors] = useState<RoleFormErrors>({})
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [createdRole, setCreatedRole] = useState<CreateRoleResponseDto | null>(null)
    const codeInputRef = useRef<HTMLInputElement>(null)
    const descriptionInputRef = useRef<HTMLInputElement>(null)

    const handleBackClick = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        onBackToDashboard()
    }

    const handleCodeChange = (value: string) => {
        setCode(value)
        if (fieldErrors.code) {
            setFieldErrors((prev) => ({ ...prev, code: undefined }))
        }
        if (submitError) {
            setSubmitError(null)
        }
        if (createdRole) {
            setCreatedRole(null)
        }
    }

    const handleDescriptionChange = (value: string) => {
        setDescription(value)
        if (fieldErrors.description) {
            setFieldErrors((prev) => ({ ...prev, description: undefined }))
        }
        if (submitError) {
            setSubmitError(null)
        }
        if (createdRole) {
            setCreatedRole(null)
        }
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSubmittingRef.current) {
            return
        }
        setSubmitError(null)
        setCreatedRole(null)

        const validationErrors = validateRoleForm(code, description)
        setFieldErrors(validationErrors)
        if (hasRoleFormErrors(validationErrors)) {
            if (validationErrors.code) {
                codeInputRef.current?.focus()
            } else if (validationErrors.description) {
                descriptionInputRef.current?.focus()
            }
            return
        }

        isSubmittingRef.current = true
        setIsSubmitting(true)
        try {
            const response = await service.createRole({ code, description }, session.token)
            setCreatedRole(response)
            setCode('')
            setDescription('')
        } catch (error) {
            if (error instanceof RoleError) {
                setSubmitError(error.message)
            } else {
                setSubmitError('No se pudo crear el rol en este momento. Inténtalo de nuevo.')
            }
        } finally {
            setIsSubmitting(false)
            isSubmittingRef.current = false
        }
    }

    return (
        <div className="dashboard-shell">
            <AppHeader session={session} onLogout={onLogout} isLoggingOut={isLoggingOut} />
            <main className="security-main">
                <div className="security-topbar">
                    <a
                        href="/dashboard"
                        className="security-back-link"
                        onClick={handleBackClick}
                    >
                        Volver al dashboard
                    </a>
                </div>
                <section className="security-hero" aria-labelledby="security-heading">
                    <h1 id="security-heading">Módulo de Seguridad</h1>
                    <p>
                        Crea nuevos roles de autorización en PostgreSQL para habilitar permisos controlados desde la API.
                    </p>
                </section>
                <section className="security-card" aria-labelledby="create-role-heading">
                    <header className="security-card-header">
                        <h2 id="create-role-heading">Alta de rol</h2>
                        <p>
                            El código debe tener exactamente 10 caracteres sin espacios y se normalizará en mayúsculas.
                        </p>
                    </header>
                    {createdRole && (
                        <div className="security-alert security-alert-success" role="status" aria-live="polite">
                            Rol creado correctamente: <strong>{createdRole.codigoDRol}</strong> ({createdRole.descripcionDRol}).
                        </div>
                    )}
                    {submitError && (
                        <div className="security-alert security-alert-error" role="alert" aria-live="assertive">
                            {submitError}
                        </div>
                    )}
                    <form className="security-form" noValidate onSubmit={handleSubmit}>
                        <div className="form-field">
                            <label htmlFor="role-code">Código de rol</label>
                            <input
                                ref={codeInputRef}
                                id="role-code"
                                name="codigoDRol"
                                type="text"
                                placeholder="ROLNUEVO00"
                                value={code}
                                onChange={(event) => handleCodeChange(event.target.value)}
                                disabled={isSubmitting}
                                aria-invalid={Boolean(fieldErrors.code)}
                                aria-describedby={
                                    fieldErrors.code ? 'role-code-hint role-code-error' : 'role-code-hint'
                                }
                                className={fieldErrors.code ? 'input-error' : undefined}
                            />
                            <p id="role-code-hint" className="security-field-hint">
                                Exactamente 10 caracteres sin espacios.
                            </p>
                            {fieldErrors.code && (
                                <p id="role-code-error" className="field-error" role="alert">
                                    {fieldErrors.code}
                                </p>
                            )}
                        </div>
                        <div className="form-field">
                            <label htmlFor="role-description">Descripción del rol</label>
                            <input
                                ref={descriptionInputRef}
                                id="role-description"
                                name="descripcionDRol"
                                type="text"
                                placeholder="Gestión de pólizas"
                                value={description}
                                onChange={(event) => handleDescriptionChange(event.target.value)}
                                disabled={isSubmitting}
                                aria-invalid={Boolean(fieldErrors.description)}
                                aria-describedby={
                                    fieldErrors.description
                                        ? 'role-description-hint role-description-error'
                                        : 'role-description-hint'
                                }
                                className={fieldErrors.description ? 'input-error' : undefined}
                            />
                            <p id="role-description-hint" className="security-field-hint">
                                Entre 3 y 255 caracteres.
                            </p>
                            {fieldErrors.description && (
                                <p id="role-description-error" className="field-error" role="alert">
                                    {fieldErrors.description}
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
                                <span>{isSubmitting ? 'Creando rol...' : 'Crear rol'}</span>
                            </button>
                        </div>
                    </form>
                </section>
            </main>
        </div>
    )
}
