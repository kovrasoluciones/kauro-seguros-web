import { describe, expect, it } from 'vitest'
import { HttpError } from './httpClient'
import { mapDomainHttpError } from './serviceErrorMapper'
import type { DomainErrorOptions, DomainHttpErrorCode } from './serviceErrorMapper'

class SampleDomainError extends Error {
    readonly code: DomainHttpErrorCode
    readonly options: DomainErrorOptions

    constructor(code: DomainHttpErrorCode, message: string, options: DomainErrorOptions) {
        super(message)
        this.name = 'SampleDomainError'
        this.code = code
        this.options = options
    }
}

const createSampleError = (
    code: DomainHttpErrorCode,
    message: string,
    options: DomainErrorOptions,
) => new SampleDomainError(code, message, options)

const SAMPLE_MESSAGES = {
    forbidden: 'No tienes permisos para esta acción.',
    conflictFallback: 'El registro ya existe.',
}

describe('serviceErrorMapper', () => {
    it('mapea 401 con mensaje por defecto y personalizado', () => {
        const httpError = new HttpError(401, 'HTTP_401', 'Unauthorized')

        const mappedDefault = mapDomainHttpError(httpError, createSampleError, SAMPLE_MESSAGES)
        expect(mappedDefault.code).toBe('UNAUTHORIZED')
        expect(mappedDefault.message).toBe(
            'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
        )
        expect(mappedDefault.options).toEqual({ backendCode: 'HTTP_401', status: 401 })

        const mappedCustom = mapDomainHttpError(httpError, createSampleError, {
            ...SAMPLE_MESSAGES,
            unauthorized: 'Sesión inválida personalizada.',
        })
        expect(mappedCustom.message).toBe('Sesión inválida personalizada.')
    })

    it('mapea 403 y 409 (con mensaje del backend y con fallback)', () => {
        const forbidden = mapDomainHttpError(
            new HttpError(403, 'HTTP_403', 'Forbidden'),
            createSampleError,
            SAMPLE_MESSAGES,
        )
        expect(forbidden.code).toBe('FORBIDDEN')
        expect(forbidden.message).toBe('No tienes permisos para esta acción.')

        const conflictWithMessage = mapDomainHttpError(
            new HttpError(409, 'SEGUR00005', 'Ya existe el código.'),
            createSampleError,
            SAMPLE_MESSAGES,
        )
        expect(conflictWithMessage.code).toBe('CONFLICT')
        expect(conflictWithMessage.message).toBe('Ya existe el código.')
        expect(conflictWithMessage.options).toEqual({ backendCode: 'SEGUR00005', status: 409 })

        const conflictFallback = mapDomainHttpError(
            new HttpError(409, 'HTTP_409', ''),
            createSampleError,
            SAMPLE_MESSAGES,
        )
        expect(conflictFallback.code).toBe('CONFLICT')
        expect(conflictFallback.message).toBe('El registro ya existe.')
    })

    it('mapea 400 preservando violations', () => {
        const violations = [{ field: 'req.campo', message: 'Campo obligatorio.' }]
        const mapped = mapDomainHttpError(
            new HttpError(400, 'CONSTRAINT_VIOLATION', 'Campo obligatorio.', violations),
            createSampleError,
            SAMPLE_MESSAGES,
        )

        expect(mapped.code).toBe('VALIDATION_ERROR')
        expect(mapped.message).toBe('Campo obligatorio.')
        expect(mapped.options).toEqual({
            backendCode: 'CONSTRAINT_VIOLATION',
            status: 400,
            violations,
        })
    })

    it.each([
        {
            httpError: new HttpError(0, 'TIMEOUT', 'Timeout agotado.'),
            expectedCode: 'TIMEOUT' as const,
        },
        {
            httpError: new HttpError(0, 'CONFIG_ERROR', 'URL inválida.'),
            expectedCode: 'CONFIG_ERROR' as const,
        },
        {
            httpError: new HttpError(0, 'NETWORK_ERROR', 'Sin red.'),
            expectedCode: 'NETWORK_ERROR' as const,
        },
        {
            httpError: new HttpError(500, 'SISTE00000', 'Error interno.'),
            expectedCode: 'SERVER_ERROR' as const,
        },
    ])('mapea $expectedCode preservando código y mensaje', ({ httpError, expectedCode }) => {
        const mapped = mapDomainHttpError(httpError, createSampleError, SAMPLE_MESSAGES)
        expect(mapped.code).toBe(expectedCode)
        expect(mapped.message).toBe(httpError.message)
        expect(mapped.options).toEqual({
            backendCode: httpError.code,
            status: httpError.status,
        })
    })
})
