import { validateEmail } from '../features/auth/loginValidation'
import { AuthError } from '../types/auth'
import type {
    AuthService,
    AuthSession,
    LoginCredentials,
    LoginRequestDto,
    LoginResponseDto,
    RefreshResponseDto,
} from '../types/auth'
import { HttpError, httpClient } from './httpClient'
import type { HttpClient } from './httpClient'

const LOGIN_ENDPOINT = '/api/seguridad/login'
const REFRESH_ENDPOINT = '/api/seguridad/refresh'
const LOGOUT_ENDPOINT = '/api/seguridad/logout'

function isValidRefreshResponse(value: unknown): value is RefreshResponseDto {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const candidate = value as Partial<RefreshResponseDto>
    return typeof candidate.token === 'string' && candidate.token.trim() !== ''
}

function buildFullName(response: LoginResponseDto): string {
    return [response.nombreDUsuario, response.apellido1DUsuario, response.apellido2DUsuario].filter((part): part is string => typeof part === 'string' && part.trim() !== '').join(' ')
}

function isValidLoginResponse(value: unknown): value is LoginResponseDto {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const candidate = value as Partial<LoginResponseDto>
    const isApellido2Valid = candidate.apellido2DUsuario === null || candidate.apellido2DUsuario === undefined || typeof candidate.apellido2DUsuario === 'string'
    return (
        typeof candidate.token === 'string' &&
        candidate.token.trim() !== '' &&
        typeof candidate.nombreDUsuario === 'string' &&
        typeof candidate.apellido1DUsuario === 'string' &&
        isApellido2Valid
    )
}

function mapHttpErrorToAuthError(error: HttpError): AuthError {
    if (error.status === 401) {
        return new AuthError('INVALID_CREDENTIALS', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.status === 400) {
        return new AuthError('VALIDATION_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
            violations: error.violations,
        })
    }
    if (error.code === 'TIMEOUT') {
        return new AuthError('TIMEOUT', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.code === 'CONFIG_ERROR') {
        return new AuthError('CONFIG_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.code === 'NETWORK_ERROR') {
        return new AuthError('NETWORK_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    return new AuthError('SERVER_ERROR', error.message, {
        backendCode: error.code,
        status: error.status,
    })
}

export function createAuthService(client: HttpClient = httpClient): AuthService {
    let inFlightRefresh: Promise<string> | null = null

    return {
        async login(credentials: LoginCredentials): Promise<AuthSession> {
            const normalizedEmail = credentials.email.trim()
            const payload: LoginRequestDto = {
                emailDUsuario: normalizedEmail,
                passwordDUsuario: credentials.password,
            }
            try {
                const response = await client.post<LoginResponseDto>(LOGIN_ENDPOINT, payload, {
                    credentials: 'include',
                    skipAuthRefresh: true,
                    skipUnauthorizedHandler: true,
                })
                if (!isValidLoginResponse(response)) {
                    throw new AuthError('SERVER_ERROR', 'La respuesta de autenticación recibida del servidor no es válida.',)
                }
                const lastName2 = response.apellido2DUsuario ?? null
                return {
                    token: response.token,
                    user: {
                        email: normalizedEmail.toLowerCase(),
                        name: buildFullName(response),
                        firstName: response.nombreDUsuario,
                        lastName1: response.apellido1DUsuario,
                        lastName2,
                    },
                    rememberMe: credentials.rememberMe,
                    authenticatedAt: new Date().toISOString(),
                }
            } catch (error) {
                if (error instanceof AuthError) {
                    throw error
                }
                if (error instanceof HttpError) {
                    throw mapHttpErrorToAuthError(error)
                }
                throw new AuthError('SERVER_ERROR', 'No se pudo iniciar sesión en este momento. Inténtalo de nuevo.',)
            }
        },

        refreshToken(): Promise<string> {
            if (inFlightRefresh !== null) {
                return inFlightRefresh
            }

            inFlightRefresh = (async () => {
                try {
                    const response = await client.post<RefreshResponseDto>(
                        REFRESH_ENDPOINT,
                        undefined,
                        {
                            credentials: 'include',
                            skipAuthRefresh: true,
                            skipUnauthorizedHandler: true,
                        },
                    )
                    if (!isValidRefreshResponse(response)) {
                        throw new AuthError(
                            'SERVER_ERROR',
                            'La respuesta de renovación de sesión recibida del servidor no es válida.',
                        )
                    }
                    return response.token
                } catch (error) {
                    if (error instanceof AuthError) {
                        throw error
                    }
                    if (error instanceof HttpError) {
                        if (error.status === 401) {
                            throw new AuthError('SESSION_EXPIRED', error.message, {
                                backendCode: error.code,
                                status: error.status,
                            })
                        }
                        throw mapHttpErrorToAuthError(error)
                    }
                    throw new AuthError(
                        'SERVER_ERROR',
                        'No se pudo renovar la sesión en este momento. Inténtalo de nuevo.',
                    )
                }
            })().finally(() => {
                inFlightRefresh = null
            })

            return inFlightRefresh
        },

        async logout(): Promise<void> {
            try {
                await client.post<void>(LOGOUT_ENDPOINT, undefined, {
                    credentials: 'include',
                    skipAuthRefresh: true,
                    skipUnauthorizedHandler: true,
                })
            } catch {
                // Completar siempre el cierre de sesión local aunque falle la petición
            }
        },

        async requestPasswordReset(email: string): Promise<void> {
            const emailError = validateEmail(email)
            if (emailError) {
                throw new AuthError('VALIDATION_ERROR', emailError)
            }
            return Promise.resolve()
        },
    }
}

export const authService: AuthService = createAuthService()
