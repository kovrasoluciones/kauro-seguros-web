import { describe, expect, it, vi } from 'vitest'
import { UserError } from '../types/users'
import { HttpError } from './httpClient'
import type { HttpClient, HttpRequestOptions } from './httpClient'
import { createUsersService } from './usersService'

type PostFn = (path: string, body?: unknown, options?: HttpRequestOptions) => Promise<unknown>
type GetFn = (path: string, options?: HttpRequestOptions) => Promise<unknown>
type HandlerFn = (handler: (() => void) | null) => () => void
type RefreshHandlerFn = (handler: (() => Promise<string | null>) | null) => () => void

function createMockClient(impl: PostFn) {
    const postMock = vi.fn<PostFn>(impl)
    const unusedGetMock = vi.fn<GetFn>(() => Promise.reject(new Error('Not implemented')))
    const unusedBodyMock = vi.fn<PostFn>(() => Promise.reject(new Error('Not implemented')))
    const setUnauthorizedHandlerMock = vi.fn<HandlerFn>(() => () => {})
    const setRefreshHandlerMock = vi.fn<RefreshHandlerFn>(() => () => {})
    const client: HttpClient = {
        get: unusedGetMock as HttpClient['get'],
        post: postMock as HttpClient['post'],
        put: unusedBodyMock as HttpClient['put'],
        patch: unusedBodyMock as HttpClient['patch'],
        delete: unusedGetMock as HttpClient['delete'],
        setUnauthorizedHandler: setUnauthorizedHandlerMock,
        setRefreshHandler: setRefreshHandlerMock,
    }
    return { client, postMock }
}

describe('usersService', () => {
    it('envía datos normalizados (email en minúsculas y password intacta) con Bearer token', async () => {
        const { client, postMock } = createMockClient(() =>
            Promise.resolve({
                emailDUsuario: 'ana@kovra.es',
                nombreDUsuario: 'ANA',
                apellido1DUsuario: 'LÓPEZ',
                apellido2DUsuario: 'GARCÍA',
            }),
        )
        const service = createUsersService(client)

        const result = await service.createUser(
            {
                email: '  ANA@Kovra.ES  ',
                firstName: ' Ana ',
                lastName1: ' López ',
                lastName2: ' García ',
                password: '  ClaveSegura1!  ',
            },
            'jwt-admin-token',
        )

        expect(postMock).toHaveBeenCalledWith(
            '/api/seguridad/persistusuario',
            {
                emailDUsuario: 'ana@kovra.es',
                passwordDUsuario: '  ClaveSegura1!  ',
                nombreDUsuario: 'Ana',
                apellido1DUsuario: 'López',
                apellido2DUsuario: 'García',
            },
            { token: 'jwt-admin-token' },
        )
        expect(result).toEqual({
            emailDUsuario: 'ana@kovra.es',
            nombreDUsuario: 'ANA',
            apellido1DUsuario: 'LÓPEZ',
            apellido2DUsuario: 'GARCÍA',
        })
    })

    it('envía apellido2DUsuario como null cuando está vacío o solo contiene espacios', async () => {
        const { client, postMock } = createMockClient(() =>
            Promise.resolve({
                emailDUsuario: 'ana@kovra.es',
                nombreDUsuario: 'ANA',
                apellido1DUsuario: 'LÓPEZ',
            }),
        )
        const service = createUsersService(client)

        const result = await service.createUser(
            {
                email: 'ana@kovra.es',
                firstName: 'Ana',
                lastName1: 'López',
                lastName2: '   ',
                password: 'ClaveSegura1!',
            },
            'jwt-admin-token',
        )

        expect(postMock).toHaveBeenCalledWith(
            '/api/seguridad/persistusuario',
            expect.objectContaining({ apellido2DUsuario: null }),
            { token: 'jwt-admin-token' },
        )
        expect(result.apellido2DUsuario).toBeNull()
    })

    it('mapea HttpError 400 a UserError VALIDATION_ERROR preservando violations', async () => {
        const violations = [
            { field: 'persistUsuario.requestUsuario.emailDUsuario', message: 'El formato del email no es válido.' },
        ]
        const { client } = createMockClient(() =>
            Promise.reject(
                new HttpError(
                    400,
                    'CONSTRAINT_VIOLATION',
                    'El formato del email no es válido.',
                    violations,
                ),
            ),
        )
        const service = createUsersService(client)

        await expect(
            service.createUser(
                { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                'token',
            ),
        ).rejects.toMatchObject({
            name: 'UserError',
            code: 'VALIDATION_ERROR',
            status: 400,
            message: 'El formato del email no es válido.',
            violations,
        })
    })

    it('mapea HttpError 401 a UserError UNAUTHORIZED', async () => {
        const { client } = createMockClient(() =>
            Promise.reject(new HttpError(401, 'HTTP_401', 'El correo o la contraseña no son correctos.')),
        )
        const service = createUsersService(client)

        await expect(
            service.createUser(
                { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                'token',
            ),
        ).rejects.toMatchObject({
            name: 'UserError',
            code: 'UNAUTHORIZED',
            status: 401,
            message: 'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
        })
    })

    it('mapea HttpError 403 a UserError FORBIDDEN', async () => {
        const { client } = createMockClient(() =>
            Promise.reject(new HttpError(403, 'HTTP_403', 'Forbidden')),
        )
        const service = createUsersService(client)

        await expect(
            service.createUser(
                { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                'token',
            ),
        ).rejects.toMatchObject({
            name: 'UserError',
            code: 'FORBIDDEN',
            status: 403,
            message: 'No tienes permisos para crear usuarios.',
        })
    })

    it('mapea HttpError 409 (SEGUR00006) a UserError CONFLICT', async () => {
        const { client } = createMockClient(() =>
            Promise.reject(
                new HttpError(409, 'SEGUR00006', 'Ya existe un usuario para el email ana@kovra.es.'),
            ),
        )
        const service = createUsersService(client)

        await expect(
            service.createUser(
                { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                'token',
            ),
        ).rejects.toMatchObject({
            name: 'UserError',
            code: 'CONFLICT',
            backendCode: 'SEGUR00006',
            status: 409,
            message: 'Ya existe un usuario para el email ana@kovra.es.',
        })
    })

    it('mapea HttpError 500, TIMEOUT, NETWORK_ERROR y CONFIG_ERROR', async () => {
        const cases = [
            {
                err: new HttpError(500, 'SISTE00000', 'No se pudo procesar la solicitud en este momento.'),
                expectedCode: 'SERVER_ERROR',
            },
            {
                err: new HttpError(0, 'TIMEOUT', 'La solicitud ha tardado demasiado tiempo. Inténtalo de nuevo.'),
                expectedCode: 'TIMEOUT',
            },
            {
                err: new HttpError(0, 'NETWORK_ERROR', 'No se pudo conectar con el servidor.'),
                expectedCode: 'NETWORK_ERROR',
            },
            {
                err: new HttpError(0, 'CONFIG_ERROR', 'La URL base no está configurada.'),
                expectedCode: 'CONFIG_ERROR',
            },
        ] as const

        for (const testCase of cases) {
            const { client } = createMockClient(() => Promise.reject(testCase.err))
            const service = createUsersService(client)

            await expect(
                service.createUser(
                    { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                    'token',
                ),
            ).rejects.toMatchObject({
                name: 'UserError',
                code: testCase.expectedCode,
                message: testCase.err.message,
            })
        }
    })

    it('rechaza con UserError SERVER_ERROR si la respuesta no tiene la forma esperada', async () => {
        const { client } = createMockClient(() => Promise.resolve({ emailDUsuario: '' }))
        const service = createUsersService(client)

        await expect(
            service.createUser(
                { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                'token',
            ),
        ).rejects.toBeInstanceOf(UserError)
    })

    it('envuelve errores inesperados no-HttpError en UserError SERVER_ERROR', async () => {
        const { client } = createMockClient(() => Promise.reject(new Error('fallo inesperado')))
        const service = createUsersService(client)

        await expect(
            service.createUser(
                { email: 'ana@kovra.es', firstName: 'Ana', lastName1: 'López', lastName2: '', password: 'ClaveSegura1!' },
                'token',
            ),
        ).rejects.toMatchObject({
            name: 'UserError',
            code: 'SERVER_ERROR',
            message: 'No se pudo crear el usuario en este momento. Inténtalo de nuevo.',
        })
    })
})
