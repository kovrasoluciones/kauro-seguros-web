import { AuthError } from '../types/auth'
import type { AuthService, AuthSession, LoginCredentials } from '../types/auth'

export const DEMO_CREDENTIALS = {
    email: 'usuario@kauroseguros.es',
    password: 'ContrasenaDemo123!',
} as const

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
        window.setTimeout(resolve, ms)
    })
}

export function createMockAuthService(delayMs = 600): AuthService {
    return {
        async login(credentials: LoginCredentials): Promise<AuthSession> {
            await delay(delayMs)
            const normalizedEmail = credentials.email.trim().toLowerCase()
            const matchesEmail = normalizedEmail === DEMO_CREDENTIALS.email
            const matchesPassword = credentials.password === DEMO_CREDENTIALS.password
            if (!matchesEmail || !matchesPassword) {
                throw new AuthError(
                    'INVALID_CREDENTIALS',
                    'El correo electrónico o la contraseña no son válidos.',
                )
            }
            return {
                user: {
                    id: 'usr-demo-001',
                    name: 'Usuario Demo',
                    email: normalizedEmail,
                    role: 'Cliente',
                },
                rememberMe: credentials.rememberMe,
                authenticatedAt: new Date().toISOString(),
            }
        },
        async logout(): Promise<void> {
            await delay(Math.min(delayMs, 150))
        },
    }
}

export const authService: AuthService = createMockAuthService()
