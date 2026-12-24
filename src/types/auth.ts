export interface LoginCredentials {
    email: string
    password: string
    rememberMe: boolean
}

export interface AuthUser {
    id: string
    name: string
    email: string
    role: string
}

export interface AuthSession {
    user: AuthUser
    rememberMe: boolean
    authenticatedAt: string
}

export type AuthErrorCode = 'INVALID_CREDENTIALS' | 'NETWORK_ERROR'

export class AuthError extends Error {
    readonly code: AuthErrorCode
    constructor(code: AuthErrorCode, message: string) {
        super(message)
        this.name = 'AuthError'
        this.code = code
    }
}

export interface AuthService {
    login(credentials: LoginCredentials): Promise<AuthSession>
    logout(): Promise<void>
}
