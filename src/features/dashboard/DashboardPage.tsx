import type { AuthSession } from '../../types/auth'
import './DashboardPage.css'

export interface DashboardPageProps {
    session: AuthSession
    onLogout: () => void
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

export function DashboardPage({ session, onLogout }: DashboardPageProps) {
    const sessionBadgeLabel = session.rememberMe ? 'Sesión persistente ("Recordarme" activado)' : 'Sesión temporal'
    return (
        <div className="dashboard-shell">
            <header className="dashboard-header">
                <div className="dashboard-header-inner">
                    <div className="dashboard-brand">
                        <svg className="dashboard-brand-mark" viewBox="0 0 40 40" width="32" height="32" fill="none" aria-hidden="true">
                            <path d="M20 3L6 8.6V18.8C6 27.6 12 34.4 20 37C28 34.4 34 27.6 34 18.8V8.6L20 3Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
                            <path d="M14.5 20.5L18.2 24.2L26 16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="dashboard-brand-name">Kauro Seguros</span>
                    </div>
                    <div className="dashboard-user-actions">
                        <div className="dashboard-user-meta">
                            <span className="dashboard-user-name">{session.user.name}</span>
                            <span className="dashboard-user-email">{session.user.email}</span>
                        </div>
                        <button type="button" className="dashboard-logout" onClick={onLogout}>
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            </header>
            <main className="dashboard-main">
                <section className="dashboard-welcome" aria-labelledby="dashboard-heading">
                    <div className="dashboard-welcome-text">
                        <span className={session.rememberMe ? 'session-badge session-badge-persistent' : 'session-badge session-badge-temporary'}>
                            {sessionBadgeLabel}
                        </span>
                        <h1 id="dashboard-heading">Bienvenido al área privada</h1>
                        <p>
                            Has iniciado sesión como <strong>{session.user.name}</strong> ({session.user.email}). Esta pantalla sirve como destino provisional mientras se implementan los módulos funcionales.
                        </p>
                    </div>
                </section>
                <section className="dashboard-grid" aria-label="Módulos próximos">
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
