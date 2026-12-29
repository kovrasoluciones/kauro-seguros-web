import { describe, expect, it, vi } from 'vitest'
import { AuthError } from '../types/auth'
import { createAuthService } from './authService'
import { HttpError } from './httpClient'
import type { HttpClient, HttpRequestOptions } from './httpClient'

type PostFn = (path: string, body?: unknown, options?: HttpRequestOptions) => Promise<unknown>
type GetFn = (path: string, options?: HttpRequestOptions) => Promise<unknown>
type HandlerFn = (handler: (() => void) | null) => () => void

function createMockClient(impl: PostFn) {
    const postMock = vi.fn<PostFn>(impl)
    const unusedGetMock = vi.fn<GetFn>(() => Promise.reject(new Error('Not implemented')))
    const unusedBodyMock = vi.fn<PostFn>(() => Promise.reject(new Error('Not implemented')))
    const setUnauthorizedHandlerMock = vi.fn<HandlerFn>(() => () => {})
    const client: HttpClient = {
        get: unusedGetMock as HttpClient['get'],
        post: postMock as HttpClient['post'],
        put: unusedBodyMock as HttpClient['put'],
        patch: unusedBodyMock as HttpClient['patch'],
        delete: unusedGetMock as HttpClient['delete'],
        setUnauthorizedHandler: setUnauthorizedHandlerMock,
    }
    return { client, postMock }
}

describe('authService', () => {
    it('envía emailDUsuario y passwordDUsuario y mapea ResponseLogin completo', async () => {
        const { client, postMock } = createMockClient(() =>
            Promise.resolve({
                token: 'jwt.header.payload',
                nombreDUsuario: 'Laura',
                apellido1DUsuario: 'Gómez',
                apellido2DUsuario: 'Ruiz',
            }),
        )
        const service = createAuthService(client)
        const session = await service.login({
            email: '  LAURA@Kovra.es ',
            password: 'PasswordSegura1!',
            rememberMe: true,
        })
        expect(postMock).toHaveBeenCalledWith('/api/seguridad/login', {
            emailDUsuario: 'LAURA@Kovra.es',
            passwordDUsuario: 'PasswordSegura1!',
        })
        expect(session.token).toBe('jwt.header.payload')
        expect(session.rememberMe).toBe(true)
        expect(session.user).toEqual({
            email: 'laura@kovra.es',
            name: 'Laura Gómez Ruiz',
            firstName: 'Laura',
            lastName1: 'Gómez',
            lastName2: 'Ruiz',
        })
        expect(typeof session.authenticatedAt).toBe('string')
    })

    it('mapea correctamente ResponseLogin cuando apellido2DUsuario es null', async () => {
        const { client } = createMockClient(() =>
            Promise.resolve({
                token: 'jwt.header.payload',
                nombreDUsuario: 'Carlos',
                apellido1DUsuario: 'Pérez',
                apellido2DUsuario: null,
            }),
        )
        const service = createAuthService(client)
        const session = await service.login({
            email: 'carlos@kovra.es',
            password: 'PasswordSegura1!',
            rememberMe: false,
        })
        expect(session.user.name).toBe('Carlos Pérez')
        expect(session.user.lastName2).toBeNull()
    })

    it.each([
        {
            caso: '401 credenciales inválidas',
            httpError: new HttpError(401, 'SEGUR00000', 'El correo o la contraseña no son correctos'),
            expectedCode: 'INVALID_CREDENTIALS',
            expectedMessage: 'El correo o la contraseña no son correctos',
        },
        {
            caso: '400 validación backend',
            httpError: new HttpError(400, 'CONSTRAINT_VIOLATION', 'El formato del email no es válido.'),
            expectedCode: 'VALIDATION_ERROR',
            expectedMessage: 'El formato del email no es válido.',
        },
        {
            caso: '500 error interno',
            httpError: new HttpError(500, 'SISTE00000', 'No se pudo procesar la solicitud en este momento.'),
            expectedCode: 'SERVER_ERROR',
            expectedMessage: 'No se pudo procesar la solicitud en este momento.',
        },
        {
            caso: 'error de red',
            httpError: new HttpError(0, 'NETWORK_ERROR', 'No se pudo conectar con el servidor.'),
            expectedCode: 'NETWORK_ERROR',
            expectedMessage: 'No se pudo conectar con el servidor.',
        },
        {
            caso: 'timeout',
            httpError: new HttpError(0, 'TIMEOUT', 'La solicitud ha tardado demasiado tiempo.'),
            expectedCode: 'TIMEOUT',
            expectedMessage: 'La solicitud ha tardado demasiado tiempo.',
        },
        {
            caso: 'error de configuración',
            httpError: new HttpError(
                0,
                'CONFIG_ERROR',
                'La URL base de la API (VITE_API_BASE_URL) no está configurada.',
            ),
            expectedCode: 'CONFIG_ERROR',
            expectedMessage: 'La URL base de la API (VITE_API_BASE_URL) no está configurada.',
        },
    ])('traduce HttpError ($caso) a AuthError', async ({ httpError, expectedCode, expectedMessage }) => {
        const { client } = createMockClient(() => Promise.reject(httpError))
        const service = createAuthService(client)

        try {
            await service.login({
                email: 'usuario@kovra.es',
                password: 'PasswordSegura1!',
                rememberMe: false,
            })
            expect.unreachable('Se esperaba AuthError')
        } catch (error) {
            expect(error).toBeInstanceOf(AuthError)
            const authError = error as AuthError
            expect(authError.code).toBe(expectedCode)
            expect(authError.message).toBe(expectedMessage)
            expect(authError.backendCode).toBe(httpError.code)
            expect(authError.status).toBe(httpError.status)
        }
    })
    it('preserva violations al traducir un HttpError 400 a AuthError', async () => {
        const violations = [
            { field: 'login.requestLogin.emailDUsuario', message: 'El formato del email no es válido.' },
        ]
        const { client } = createMockClient(() =>
            Promise.reject(
                new HttpError(400, 'CONSTRAINT_VIOLATION', 'El formato del email no es válido.', violations),
            ),
        )
        const service = createAuthService(client)

        await expect(
            service.login({
                email: 'usuario@kovra.es',
                password: 'PasswordSegura1!',
                rememberMe: false,
            }),
        ).rejects.toMatchObject({
            name: 'AuthError',
            code: 'VALIDATION_ERROR',
            status: 400,
            violations,
        })
    })

    it('lanza SERVER_ERROR si la respuesta 200 no incluye token válido', async () => {
        const { client } = createMockClient(() =>
            Promise.resolve({
                token: '',
                nombreDUsuario: 'Laura',
                apellido1DUsuario: 'Gómez',
                apellido2DUsuario: null,
            }),
        )
        const service = createAuthService(client)
        await expect(
            service.login({
                email: 'laura@kovra.es',
                password: 'PasswordSegura1!',
                rememberMe: false,
            }),
        ).rejects.toMatchObject({
            name: 'AuthError',
            code: 'SERVER_ERROR',
        })
    })

    it('envuelve errores inesperados no-HttpError en AuthError SERVER_ERROR', async () => {
        const { client } = createMockClient(() => Promise.reject(new Error('Unexpected failure')))
        const service = createAuthService(client)

        await expect(
            service.login({
                email: 'laura@kovra.es',
                password: 'PasswordSegura1!',
                rememberMe: false,
            }),
        ).rejects.toMatchObject({
            name: 'AuthError',
            code: 'SERVER_ERROR',
            message: 'No se pudo iniciar sesión en este momento. Inténtalo de nuevo.',
        })
    })

    it('resuelve logout sin errores', async () => {
        const { client } = createMockClient(() => Promise.resolve(undefined))
        const service = createAuthService(client)

        await expect(service.logout()).resolves.toBeUndefined()
    })

    it('resuelve requestPasswordReset con un correo válido', async () => {
        const { client } = createMockClient(() => Promise.resolve(undefined))
        const service = createAuthService(client)

        await expect(service.requestPasswordReset(' usuario@kauroseguros.es ')).resolves.toBeUndefined()
    })

    it('rechaza requestPasswordReset con AuthError VALIDATION_ERROR ante correo vacío o inválido', async () => {
        const { client } = createMockClient(() => Promise.resolve(undefined))
        const service = createAuthService(client)

        await expect(service.requestPasswordReset('   ')).rejects.toMatchObject({
            name: 'AuthError',
            code: 'VALIDATION_ERROR',
            message: 'El correo electrónico es obligatorio',
        })
        await expect(service.requestPasswordReset('correo-sin-formato')).rejects.toMatchObject({
            name: 'AuthError',
            code: 'VALIDATION_ERROR',
            message: 'Introduce un correo electrónico válido',
        })
    })
})
