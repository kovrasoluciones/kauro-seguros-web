import { describe, expect, it, vi } from 'vitest'
import { RoleError } from '../types/roles'
import { HttpError } from './httpClient'
import type { HttpClient, HttpRequestOptions } from './httpClient'
import { createRolesService } from './rolesService'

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

describe('rolesService', () => {
    it('envía codigoDRol normalizado y cabecera token al endpoint persistrol', async () => {
        const { client, postMock } = createMockClient(() =>
            Promise.resolve({
                codigoDRol: 'ROLNUEVO00',
                descripcionDRol: 'ROL DE PRUEBA',
            }),
        )
        const service = createRolesService(client)

        const result = await service.createRole(
            { code: ' rolnuevo00 ', description: ' Rol de prueba ' },
            'jwt-token-valido',
        )

        expect(postMock).toHaveBeenCalledWith(
            '/api/seguridad/persistrol',
            {
                codigoDRol: 'ROLNUEVO00',
                descripcionDRol: 'Rol de prueba',
            },
            { token: 'jwt-token-valido' },
        )
        expect(result).toEqual({
            codigoDRol: 'ROLNUEVO00',
            descripcionDRol: 'ROL DE PRUEBA',
        })
    })

    it('mapea HttpError 400 a RoleError VALIDATION_ERROR preservando violations', async () => {
        const violations = [
            { field: 'persistRol.requestRol.codigoDRol', message: 'El código de rol debe contener 10 caracteres.' },
        ]
        const { client } = createMockClient(() =>
            Promise.reject(
                new HttpError(
                    400,
                    'CONSTRAINT_VIOLATION',
                    'El código de rol debe contener 10 caracteres.',
                    violations,
                ),
            ),
        )
        const service = createRolesService(client)

        await expect(
            service.createRole({ code: 'ROLNUEVO00', description: 'Rol válido' }, 'token'),
        ).rejects.toMatchObject({
            name: 'RoleError',
            code: 'VALIDATION_ERROR',
            status: 400,
            message: 'El código de rol debe contener 10 caracteres.',
            violations,
        })
    })

    it('mapea HttpError 401 a RoleError UNAUTHORIZED con mensaje de sesión', async () => {
        const { client } = createMockClient(() =>
            Promise.reject(
                new HttpError(401, 'HTTP_401', 'El correo o la contraseña no son correctos.'),
            ),
        )
        const service = createRolesService(client)

        await expect(
            service.createRole({ code: 'ROLNUEVO00', description: 'Rol válido' }, 'token'),
        ).rejects.toMatchObject({
            name: 'RoleError',
            code: 'UNAUTHORIZED',
            status: 401,
            message: 'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
        })
    })

    it('mapea HttpError 403 a RoleError FORBIDDEN', async () => {
        const { client } = createMockClient(() =>
            Promise.reject(new HttpError(403, 'HTTP_403', 'Forbidden')),
        )
        const service = createRolesService(client)

        await expect(
            service.createRole({ code: 'ROLNUEVO00', description: 'Rol válido' }, 'token'),
        ).rejects.toMatchObject({
            name: 'RoleError',
            code: 'FORBIDDEN',
            status: 403,
            message: 'No tienes permisos para crear roles.',
        })
    })

    it('mapea HttpError 409 (SEGUR00005) a RoleError CONFLICT', async () => {
        const { client } = createMockClient(() =>
            Promise.reject(
                new HttpError(409, 'SEGUR00005', 'Ya existe un rol para el código ROLNUEVO00.'),
            ),
        )
        const service = createRolesService(client)

        await expect(
            service.createRole({ code: 'ROLNUEVO00', description: 'Rol duplicado' }, 'token'),
        ).rejects.toMatchObject({
            name: 'RoleError',
            code: 'CONFLICT',
            backendCode: 'SEGUR00005',
            status: 409,
            message: 'Ya existe un rol para el código ROLNUEVO00.',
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
            const service = createRolesService(client)

            await expect(
                service.createRole({ code: 'ROLNUEVO00', description: 'Rol válido' }, 'token'),
            ).rejects.toMatchObject({
                name: 'RoleError',
                code: testCase.expectedCode,
                message: testCase.err.message,
            })
        }
    })

    it('rechaza con RoleError SERVER_ERROR si la respuesta no tiene la forma esperada', async () => {
        const { client } = createMockClient(() => Promise.resolve({ codigoDRol: '' }))
        const service = createRolesService(client)

        await expect(
            service.createRole({ code: 'ROLNUEVO00', description: 'Rol válido' }, 'token'),
        ).rejects.toBeInstanceOf(RoleError)
    })

    it('envuelve errores inesperados no-HttpError en RoleError SERVER_ERROR', async () => {
        const { client } = createMockClient(() => Promise.reject(new Error('fallo inesperado')))
        const service = createRolesService(client)

        await expect(
            service.createRole({ code: 'ROLNUEVO00', description: 'Rol válido' }, 'token'),
        ).rejects.toMatchObject({
            name: 'RoleError',
            code: 'SERVER_ERROR',
            message: 'No se pudo crear el rol en este momento. Inténtalo de nuevo.',
        })
    })
})
