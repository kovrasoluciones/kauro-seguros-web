import { BrandMark } from './BrandMark'
import type { AuthSession } from '../types/auth'
import './AppHeader.css'

export interface AppHeaderProps {
    session: AuthSession
    onLogout: () => void
    isLoggingOut?: boolean
}

export function AppHeader({ session, onLogout, isLoggingOut = false }: AppHeaderProps) {
    return (
        <header className="dashboard-header">
            <div className="dashboard-header-inner">
                <div className="dashboard-brand">
                    <BrandMark size={32} className="dashboard-brand-mark" fillOpacity={0.14} />
                    <span className="dashboard-brand-name">Kauro Seguros</span>
                </div>
                <div className="dashboard-user-actions">
                    <div className="dashboard-user-meta">
                        <span className="dashboard-user-name">{session.user.name}</span>
                        <span className="dashboard-user-email">{session.user.email}</span>
                    </div>
                    <button
                        type="button"
                        className="dashboard-logout"
                        onClick={onLogout}
                        disabled={isLoggingOut}
                        aria-busy={isLoggingOut}
                    >
                        {isLoggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                    </button>
                </div>
            </div>
        </header>
    )
}
