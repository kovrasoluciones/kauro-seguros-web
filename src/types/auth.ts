import type { ApiViolation } from '../services/httpClient'

export interface LoginCredentials {
    email: string
    password: string
    rememberMe: boolean
}

export interface LoginRequestDto {
    emailDUsuario: string
    passwordDUsuario: string
}

export interface LoginResponseDto {
    token: string
    nombreDUsuario: string
    apellido1DUsuario: string
    apellido2DUsuario: string | null
}

export interface AuthUser {
    email: string
    name: string
    firstName: string
    lastName1: string
    lastName2: string | null
}

export interface AuthSession {
    /**
     * Almacenamiento temporal del JWT en cliente hasta la migración a
     * refresh token en cookie HttpOnly (kovrasoluciones/kauro-seguros#7).
     */
    token: string
    user: AuthUser
    rememberMe: boolean
    authenticatedAt: string
}

export type AuthErrorCode = | 'INVALID_CREDENTIALS' | 'VALIDATION_ERROR' | 'NETWORK_ERROR' | 'TIMEOUT' | 'SERVER_ERROR' | 'CONFIG_ERROR'

export class AuthError extends Error {
    readonly code: AuthErrorCode
    readonly backendCode?: string
    readonly status?: number
    readonly violations: ApiViolation[]
    constructor(
        code: AuthErrorCode,
        message: string,
        options?: { backendCode?: string; status?: number; violations?: ApiViolation[] },
    ) {
        super(message)
        this.name = 'AuthError'
        this.code = code
        this.backendCode = options?.backendCode
        this.status = options?.status
        this.violations = options?.violations ?? []
    }
}

export interface AuthService {
    login(credentials: LoginCredentials): Promise<AuthSession>
    logout(): Promise<void>
    requestPasswordReset(email: string): Promise<void>
}
