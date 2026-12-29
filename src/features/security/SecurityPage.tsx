import { useState } from 'react'
import type { MouseEvent } from 'react'
import { AppHeader } from '../../components/AppHeader'
import { rolesService } from '../../services/rolesService'
import { usersService } from '../../services/usersService'
import type { AuthSession } from '../../types/auth'
import type { RolesService } from '../../types/roles'
import type { UsersService } from '../../types/users'
import { CreateRoleForm } from './CreateRoleForm'
import { CreateUserForm } from './CreateUserForm'
import '../../styles/forms.css'
import './SecurityPage.css'

type SecuritySection = 'roles' | 'users'

interface SecurityMenuItem {
    id: SecuritySection
    label: string
    description: string
}

const SECURITY_MENU_ITEMS: readonly SecurityMenuItem[] = [
    {
        id: 'roles',
        label: 'Alta de roles',
        description: 'Crea nuevos códigos de rol en PostgreSQL',
    },
    {
        id: 'users',
        label: 'Alta de usuarios',
        description: 'Registra nuevas cuentas con contraseña inicial',
    },
]

export interface SecurityPageProps {
    session: AuthSession
    onBackToDashboard: () => void
    onLogout: () => void
    isLoggingOut?: boolean
    service?: RolesService
    userService?: UsersService
}

export function SecurityPage({
    session,
    onBackToDashboard,
    onLogout,
    isLoggingOut = false,
    service = rolesService,
    userService = usersService,
}: SecurityPageProps) {
    const [activeSection, setActiveSection] = useState<SecuritySection>('roles')

    const handleBackClick = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        onBackToDashboard()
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
                        Selecciona una acción en el menú para gestionar roles y usuarios en PostgreSQL.
                    </p>
                </section>
                <div className="security-workspace">
                    <aside className="security-sidebar">
                        <nav className="security-menu" aria-label="Acciones del módulo de Seguridad">
                            <p className="security-menu-title">Acciones</p>
                            <div className="security-menu-list">
                                {SECURITY_MENU_ITEMS.map((item) => {
                                    const isActive = activeSection === item.id
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            className={
                                                isActive
                                                    ? 'security-menu-item security-menu-item-active'
                                                    : 'security-menu-item'
                                            }
                                            aria-current={isActive ? 'page' : undefined}
                                            onClick={() => setActiveSection(item.id)}
                                        >
                                            <span className="security-menu-item-label">{item.label}</span>
                                            <span className="security-menu-item-description">
                                                {item.description}
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>
                        </nav>
                    </aside>
                    <div className="security-panel">
                        {activeSection === 'roles' ? (
                            <CreateRoleForm token={session.token} service={service} />
                        ) : (
                            <CreateUserForm token={session.token} service={userService} />
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}
