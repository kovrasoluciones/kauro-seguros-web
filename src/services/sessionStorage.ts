import type { AuthSession } from '../types/auth'

const SESSION_STORAGE_KEY = 'kauro.auth.session'

function isValidSession(value: unknown): value is AuthSession {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const candidate = value as Partial<AuthSession>
    const user = candidate.user
    if (typeof user !== 'object' || user === null) {
        return false
    }
    return (
        typeof user.id === 'string' &&
        typeof user.name === 'string' &&
        typeof user.email === 'string' &&
        typeof user.role === 'string' &&
        typeof candidate.rememberMe === 'boolean' &&
        typeof candidate.authenticatedAt === 'string'
    )
}

function readFromStorage(storage: Storage): AuthSession | null {
    try {
        const raw = storage.getItem(SESSION_STORAGE_KEY)
        if (!raw) {
            return null
        }
        const parsed: unknown = JSON.parse(raw)
        if (!isValidSession(parsed)) {
            storage.removeItem(SESSION_STORAGE_KEY)
            return null
        }
        return parsed
    } catch {
        return null
    }
}

export function saveSession(session: AuthSession): void {
    const serialized = JSON.stringify(session)
    try {
        if (session.rememberMe) {
            window.localStorage.setItem(SESSION_STORAGE_KEY, serialized)
            window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
        } else {
            window.sessionStorage.setItem(SESSION_STORAGE_KEY, serialized)
            window.localStorage.removeItem(SESSION_STORAGE_KEY)
        }
    } catch {
        // Ignorar errores de almacenamiento (modo privado o cuota excedida)
    }
}

export function loadSession(): AuthSession | null {
    return readFromStorage(window.localStorage) ?? readFromStorage(window.sessionStorage)
}

export function clearSession(): void {
    try {
        window.localStorage.removeItem(SESSION_STORAGE_KEY)
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
    } catch {
        // Ignorar errores de almacenamiento
    }
}
