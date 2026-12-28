import type { MouseEvent } from 'react'
import { AppHeader } from '../../components/AppHeader'
import type { AuthSession } from '../../types/auth'
import './DashboardPage.css'

export interface DashboardPageProps {
    session: AuthSession
    onLogout: () => void
    isLoggingOut?: boolean
    canAccessSecurity?: boolean
    onNavigateSecurity?: () => void
}

const PLACEHOLDER_MODULES = [
    {
        id: 'polizas',
        title: 'Pólizas',
        description: 'Consulta el detalle de tus coberturas activas, vencimientos y recibos.',
    },
    {
        id: 'siniestros',
        title: 'Siniestros',
        description: 'Declara incidencias y revisa el estado de tus expedientes abiertos.',
    },
    {
        id: 'asistencia',
        title: 'Asistencia',
        description: 'Accede rápidamente a los canales de soporte y contacto de Kauro Seguros.',
    },
] as const

export function DashboardPage({
    session,
    onLogout,
    isLoggingOut = false,
    canAccessSecurity = false,
    onNavigateSecurity,
}: DashboardPageProps) {
    const sessionBadgeLabel = session.rememberMe
        ? 'Sesión persistente ("Recordarme" activado)'
        : 'Sesión temporal'

    const handleSecurityClick = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        onNavigateSecurity?.()
    }

    return (
        <div className="dashboard-shell">
            <AppHeader session={session} onLogout={onLogout} isLoggingOut={isLoggingOut} />
            <main className="dashboard-main">
                <section className="dashboard-welcome" aria-labelledby="dashboard-heading">
                    <div className="dashboard-welcome-text">
                        <span
                            className={
                                session.rememberMe
                                    ? 'session-badge session-badge-persistent'
                                    : 'session-badge session-badge-temporary'
                            }
                        >
                            {sessionBadgeLabel}
                        </span>
                        <h1 id="dashboard-heading">Bienvenido al área privada</h1>
                        <p>
                            Has iniciado sesión como <strong>{session.user.name}</strong> ({session.user.email}). Esta pantalla sirve como destino provisional mientras se implementan los módulos funcionales.
                        </p>
                    </div>
                </section>
                <section className="dashboard-grid" aria-label="Módulos del área privada">
                    {canAccessSecurity && (
                        <article className="dashboard-card dashboard-card-active">
                            <span className="dashboard-card-tag dashboard-card-tag-active">
                                Disponible
                            </span>
                            <h2>Seguridad</h2>
                            <p>
                                Gestiona el alta de nuevos roles de autorización y usuarios para la plataforma.
                            </p>
                            <a
                                href="/seguridad"
                                className="dashboard-card-action"
                                onClick={handleSecurityClick}
                            >
                                Acceder a Seguridad
                            </a>
                        </article>
                    )}
                    {PLACEHOLDER_MODULES.map((module) => (
                        <article key={module.id} className="dashboard-card">
                            <span className="dashboard-card-tag">Próximamente</span>
                            <h2>{module.title}</h2>
                            <p>{module.description}</p>
                        </article>
                    ))}
                </section>
            </main>
        </div>
    )
}
