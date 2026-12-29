import type { ApiViolation, HttpError } from './httpClient'

export type DomainHttpErrorCode =
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'CONFLICT'
    | 'VALIDATION_ERROR'
    | 'NETWORK_ERROR'
    | 'TIMEOUT'
    | 'SERVER_ERROR'
    | 'CONFIG_ERROR'

export interface DomainErrorOptions {
    backendCode?: string
    status?: number
    violations?: ApiViolation[]
}

export interface DomainHttpErrorMessages {
    unauthorized?: string
    forbidden: string
    conflictFallback: string
}

const DEFAULT_UNAUTHORIZED_MESSAGE =
    'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.'

export function mapDomainHttpError<TError extends Error>(
    error: HttpError,
    createError: (
        code: DomainHttpErrorCode,
        message: string,
        options: DomainErrorOptions,
    ) => TError,
    messages: DomainHttpErrorMessages,
): TError {
    if (error.status === 401) {
        return createError(
            'UNAUTHORIZED',
            messages.unauthorized ?? DEFAULT_UNAUTHORIZED_MESSAGE,
            {
                backendCode: error.code,
                status: error.status,
            },
        )
    }
    if (error.status === 403) {
        return createError('FORBIDDEN', messages.forbidden, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.status === 409) {
        return createError('CONFLICT', error.message || messages.conflictFallback, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.status === 400) {
        return createError('VALIDATION_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
            violations: error.violations,
        })
    }
    if (error.code === 'TIMEOUT') {
        return createError('TIMEOUT', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.code === 'CONFIG_ERROR') {
        return createError('CONFIG_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.code === 'NETWORK_ERROR') {
        return createError('NETWORK_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    return createError('SERVER_ERROR', error.message, {
        backendCode: error.code,
        status: error.status,
    })
}
