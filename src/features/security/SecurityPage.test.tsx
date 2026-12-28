import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../types/auth'
import { RoleError } from '../../types/roles'
import type { CreateRoleResponseDto, RolesService } from '../../types/roles'
import { SecurityPage } from './SecurityPage'

const MOCK_SESSION: AuthSession = {
    token: 'mock-jwt-token',
    user: {
        email: 'admin@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
    },
    rememberMe: false,
    authenticatedAt: '2026-12-28T12:00:00.000Z',
}

describe('SecurityPage', () => {
    it('crea un rol correctamente, evita envíos duplicados y limpia el formulario', async () => {
        let resolveCreate!: (value: CreateRoleResponseDto) => void
        const createPromise = new Promise<CreateRoleResponseDto>((resolve) => {
            resolveCreate = resolve
        })
        const createRole = vi.fn<RolesService['createRole']>().mockReturnValue(createPromise)
        const service: RolesService = { createRole }

        const user = userEvent.setup()
        render(
            <SecurityPage
                session={MOCK_SESSION}
                onBackToDashboard={vi.fn()}
                onLogout={vi.fn()}
                service={service}
            />,
        )

        const codeInput = screen.getByLabelText('Código de rol')
        const descriptionInput = screen.getByLabelText('Descripción del rol')

        await user.type(codeInput, 'ROLNUEVO00')
        await user.type(descriptionInput, 'Gestión de pólizas')
        await user.click(screen.getByRole('button', { name: 'Crear rol' }))

        const loadingButton = screen.getByRole('button', { name: 'Creando rol...' })
        expect(loadingButton).toBeDisabled()
        expect(loadingButton).toHaveAttribute('aria-busy', 'true')
        expect(codeInput).toBeDisabled()
        expect(descriptionInput).toBeDisabled()

        await user.click(loadingButton)
        expect(createRole).toHaveBeenCalledTimes(1)
        expect(createRole).toHaveBeenCalledWith(
            { code: 'ROLNUEVO00', description: 'Gestión de pólizas' },
            'mock-jwt-token',
        )

        resolveCreate({
            codigoDRol: 'ROLNUEVO00',
            descripcionDRol: 'GESTIÓN DE PÓLIZAS',
        })

        const statusBanner = await screen.findByRole('status')
        expect(statusBanner).toHaveTextContent('ROLNUEVO00')
        expect(statusBanner).toHaveTextContent('GESTIÓN DE PÓLIZAS')
        expect(codeInput).toHaveValue('')
        expect(descriptionInput).toHaveValue('')
        expect(screen.getByRole('button', { name: 'Crear rol' })).toBeEnabled()
    })

    it.each([
        {
            code: '',
            description: 'Rol sin código',
            expectedField: 'code' as const,
            expectedMessage: 'El código de rol es obligatorio',
        },
        {
            code: 'CORTO',
            description: 'Descripción ok',
            expectedField: 'code' as const,
            expectedMessage: 'El código de rol debe contener exactamente 10 caracteres',
        },
        {
            code: 'ROLNUEVO00',
            description: '',
            expectedField: 'description' as const,
            expectedMessage: 'La descripción del rol es obligatoria',
        },
        {
            code: 'ROLNUEVO00',
            description: 'AB',
            expectedField: 'description' as const,
            expectedMessage: 'La descripción del rol debe contener entre 3 y 255 caracteres',
        },
    ])(
        'valida en cliente ($code / $description) sin invocar al servicio y enfoca el primer campo inválido',
        async ({ code, description, expectedField, expectedMessage }) => {
            const createRole = vi.fn<RolesService['createRole']>()
            const user = userEvent.setup()

            render(
                <SecurityPage
                    session={MOCK_SESSION}
                    onBackToDashboard={vi.fn()}
                    onLogout={vi.fn()}
                    service={{ createRole }}
                />,
            )

            const codeInput = screen.getByLabelText('Código de rol')
            const descriptionInput = screen.getByLabelText('Descripción del rol')

            if (code !== '') {
                await user.type(codeInput, code)
            }
            if (description !== '') {
                await user.type(descriptionInput, description)
            }
            await user.click(screen.getByRole('button', { name: 'Crear rol' }))

            expect(screen.getByRole('alert')).toHaveTextContent(expectedMessage)
            if (expectedField === 'code') {
                expect(codeInput).toHaveFocus()
                expect(codeInput).toHaveAttribute('aria-invalid', 'true')
            } else {
                expect(descriptionInput).toHaveFocus()
                expect(descriptionInput).toHaveAttribute('aria-invalid', 'true')
            }
            expect(createRole).not.toHaveBeenCalled()
        },
    )

    it.each([
        {
            error: new RoleError('VALIDATION_ERROR', 'El código de rol debe contener 10 caracteres.', {
                backendCode: 'CONSTRAINT_VIOLATION',
                status: 400,
            }),
            expectedText: 'El código de rol debe contener 10 caracteres.',
        },
        {
            error: new RoleError(
                'UNAUTHORIZED',
                'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
                { backendCode: 'HTTP_401', status: 401 },
            ),
            expectedText: 'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
        },
        {
            error: new RoleError('FORBIDDEN', 'No tienes permisos para crear roles.', {
                backendCode: 'HTTP_403',
                status: 403,
            }),
            expectedText: 'No tienes permisos para crear roles.',
        },
        {
            error: new RoleError('CONFLICT', 'Ya existe un rol para el código ROLNUEVO00.', {
                backendCode: 'SEGUR00005',
                status: 409,
            }),
            expectedText: 'Ya existe un rol para el código ROLNUEVO00.',
        },
        {
            error: new RoleError('SERVER_ERROR', 'No se pudo procesar la solicitud en este momento.', {
                backendCode: 'SISTE00000',
                status: 500,
            }),
            expectedText: 'No se pudo procesar la solicitud en este momento.',
        },
        {
            error: new Error('fallo inesperado'),
            expectedText: 'No se pudo crear el rol en este momento. Inténtalo de nuevo.',
        },
    ])(
        'muestra error accesible ($expectedText) y mantiene operativo el formulario',
        async ({ error, expectedText }) => {
            const createRole = vi.fn<RolesService['createRole']>().mockRejectedValue(error)
            const user = userEvent.setup()

            render(
                <SecurityPage
                    session={MOCK_SESSION}
                    onBackToDashboard={vi.fn()}
                    onLogout={vi.fn()}
                    service={{ createRole }}
                />,
            )

            const codeInput = screen.getByLabelText('Código de rol')
            const descriptionInput = screen.getByLabelText('Descripción del rol')

            await user.type(codeInput, 'ROLNUEVO00')
            await user.type(descriptionInput, 'Descripción válida')
            await user.click(screen.getByRole('button', { name: 'Crear rol' }))

            expect(await screen.findByRole('alert')).toHaveTextContent(expectedText)
            expect(codeInput).toHaveValue('ROLNUEVO00')
            expect(descriptionInput).toHaveValue('Descripción válida')
            expect(codeInput).toBeEnabled()
            expect(descriptionInput).toBeEnabled()
            expect(screen.getByRole('button', { name: 'Crear rol' })).toBeEnabled()
        },
    )

    it('invoca onBackToDashboard al pulsar el enlace de regreso', async () => {
        const onBackToDashboard = vi.fn()
        const user = userEvent.setup()

        render(
            <SecurityPage
                session={MOCK_SESSION}
                onBackToDashboard={onBackToDashboard}
                onLogout={vi.fn()}
                service={{ createRole: vi.fn() }}
            />,
        )

        await user.click(screen.getByRole('link', { name: 'Volver al dashboard' }))
        expect(onBackToDashboard).toHaveBeenCalledTimes(1)
    })
})
