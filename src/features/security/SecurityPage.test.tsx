import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../types/auth'
import { RoleError } from '../../types/roles'
import type { CreateRoleResponseDto, RolesService } from '../../types/roles'
import { UserError } from '../../types/users'
import type { CreateUserResponseDto, UsersService } from '../../types/users'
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

        expect(codeInput).toHaveAttribute('autocomplete', 'off')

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

    it('mapea violations 400 del backend en el alta de rol y muestra las no mapeadas en alerta global', async () => {
        const createRole = vi.fn<RolesService['createRole']>().mockRejectedValue(
            new RoleError(
                'VALIDATION_ERROR',
                'Código de rol no permitido. Regla general incumplida.',
                {
                    backendCode: 'CONSTRAINT_VIOLATION',
                    status: 400,
                    violations: [
                        {
                            field: 'persistRol.requestRol.codigoDRol',
                            message: 'Código de rol no permitido.',
                        },
                        {
                            field: 'persistRol.requestRol.otros',
                            message: 'Regla general incumplida.',
                        },
                    ],
                },
            ),
        )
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
        await user.type(codeInput, 'ROLNUEVO00')
        await user.type(screen.getByLabelText('Descripción del rol'), 'Descripción válida')
        await user.click(screen.getByRole('button', { name: 'Crear rol' }))

        expect(await screen.findByText('Código de rol no permitido.')).toBeInTheDocument()
        expect(codeInput).toHaveAttribute('aria-invalid', 'true')
        expect(codeInput).toHaveAttribute('aria-describedby', 'role-code-hint role-code-error')
        expect(screen.getByText('Regla general incumplida.')).toHaveClass('security-alert-error')
        await waitFor(() => {
            expect(codeInput).toHaveFocus()
        })
    })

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

    it('permite alternar entre Alta de roles y Alta de usuarios desde el menú de acciones', async () => {
        const user = userEvent.setup()

        render(
            <SecurityPage
                session={MOCK_SESSION}
                onBackToDashboard={vi.fn()}
                onLogout={vi.fn()}
                service={{ createRole: vi.fn() }}
                userService={{ createUser: vi.fn() }}
            />,
        )

        const rolesButton = screen.getByRole('button', { name: /Alta de roles/i })
        const usersButton = screen.getByRole('button', { name: /Alta de usuarios/i })

        expect(rolesButton).toHaveAttribute('aria-current', 'page')
        expect(usersButton).not.toHaveAttribute('aria-current')
        expect(screen.getByRole('heading', { name: 'Alta de rol' })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Alta de usuario' })).not.toBeInTheDocument()

        await user.click(usersButton)
        expect(usersButton).toHaveAttribute('aria-current', 'page')
        expect(rolesButton).not.toHaveAttribute('aria-current')
        expect(screen.getByRole('heading', { name: 'Alta de usuario' })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Alta de rol' })).not.toBeInTheDocument()

        await user.click(rolesButton)
        expect(rolesButton).toHaveAttribute('aria-current', 'page')
        expect(screen.getByRole('heading', { name: 'Alta de rol' })).toBeInTheDocument()
    })

    describe('Alta de usuario', () => {
        async function openUsersSection(user: ReturnType<typeof userEvent.setup>) {
            await user.click(screen.getByRole('button', { name: /Alta de usuarios/i }))
        }

        it('crea un usuario correctamente sin mostrar contraseña, evita doble envío y limpia el formulario', async () => {
            let resolveCreate!: (value: CreateUserResponseDto) => void
            const createPromise = new Promise<CreateUserResponseDto>((resolve) => {
                resolveCreate = resolve
            })
            const createUser = vi.fn<UsersService['createUser']>().mockReturnValue(createPromise)
            const user = userEvent.setup()

            render(
                <SecurityPage
                    session={MOCK_SESSION}
                    onBackToDashboard={vi.fn()}
                    onLogout={vi.fn()}
                    service={{ createRole: vi.fn() }}
                    userService={{ createUser }}
                />,
            )
            await openUsersSection(user)

            const emailInput = screen.getByLabelText('Correo electrónico')
            const firstNameInput = screen.getByLabelText('Nombre')
            const lastName1Input = screen.getByLabelText('Primer apellido')
            const lastName2Input = screen.getByLabelText('Segundo apellido (opcional)')
            const passwordInput = screen.getByLabelText('Contraseña')

            await user.type(emailInput, 'ana@kovra.es')
            await user.type(firstNameInput, 'Ana')
            await user.type(lastName1Input, 'López')
            await user.type(lastName2Input, 'García')
            await user.type(passwordInput, 'ClaveSegura1!')
            await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

            const loadingButton = screen.getByRole('button', { name: 'Creando usuario...' })
            expect(loadingButton).toBeDisabled()
            expect(loadingButton).toHaveAttribute('aria-busy', 'true')
            expect(emailInput).toBeDisabled()
            expect(passwordInput).toBeDisabled()

            await user.click(loadingButton)
            expect(createUser).toHaveBeenCalledTimes(1)
            expect(createUser).toHaveBeenCalledWith(
                {
                    email: 'ana@kovra.es',
                    firstName: 'Ana',
                    lastName1: 'López',
                    lastName2: 'García',
                    password: 'ClaveSegura1!',
                },
                'mock-jwt-token',
            )

            resolveCreate({
                emailDUsuario: 'ana@kovra.es',
                nombreDUsuario: 'ANA',
                apellido1DUsuario: 'LÓPEZ',
                apellido2DUsuario: 'GARCÍA',
            })

            const statusBanner = await screen.findByRole('status')
            expect(statusBanner).toHaveTextContent('ANA LÓPEZ GARCÍA')
            expect(statusBanner).toHaveTextContent('ana@kovra.es')
            expect(statusBanner).not.toHaveTextContent('ClaveSegura1!')
            expect(emailInput).toHaveValue('')
            expect(firstNameInput).toHaveValue('')
            expect(lastName1Input).toHaveValue('')
            expect(lastName2Input).toHaveValue('')
            expect(passwordInput).toHaveValue('')
            expect(passwordInput).toHaveAttribute('type', 'password')
            expect(screen.getByRole('button', { name: 'Crear usuario' })).toBeEnabled()
        })

        it('alterna la visibilidad de la contraseña y actualiza aria-pressed', async () => {
            const user = userEvent.setup()

            render(
                <SecurityPage
                    session={MOCK_SESSION}
                    onBackToDashboard={vi.fn()}
                    onLogout={vi.fn()}
                    service={{ createRole: vi.fn() }}
                    userService={{ createUser: vi.fn() }}
                />,
            )
            await openUsersSection(user)

            const passwordInput = screen.getByLabelText('Contraseña')
            const toggleButton = screen.getByRole('button', { name: 'Mostrar contraseña' })
            expect(passwordInput).toHaveAttribute('type', 'password')
            expect(toggleButton).toHaveAttribute('aria-pressed', 'false')

            await user.click(toggleButton)
            const hideButton = screen.getByRole('button', { name: 'Ocultar contraseña' })
            expect(passwordInput).toHaveAttribute('type', 'text')
            expect(hideButton).toHaveAttribute('aria-pressed', 'true')

            await user.click(hideButton)
            expect(passwordInput).toHaveAttribute('type', 'password')
            expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveAttribute(
                'aria-pressed',
                'false',
            )
        })

        it.each([
            {
                email: '',
                firstName: 'Ana',
                lastName1: 'López',
                password: 'ClaveSegura1!',
                expectedLabel: 'Correo electrónico',
                expectedMessage: 'El correo electrónico es obligatorio',
            },
            {
                email: 'correo-invalido',
                firstName: 'Ana',
                lastName1: 'López',
                password: 'ClaveSegura1!',
                expectedLabel: 'Correo electrónico',
                expectedMessage: 'Introduce un correo electrónico válido',
            },
            {
                email: 'ana@kovra.es',
                firstName: '',
                lastName1: 'López',
                password: 'ClaveSegura1!',
                expectedLabel: 'Nombre',
                expectedMessage: 'El nombre es obligatorio',
            },
            {
                email: 'ana@kovra.es',
                firstName: 'Ana',
                lastName1: '',
                password: 'ClaveSegura1!',
                expectedLabel: 'Primer apellido',
                expectedMessage: 'El primer apellido es obligatorio',
            },
            {
                email: 'ana@kovra.es',
                firstName: 'Ana',
                lastName1: 'López',
                password: '',
                expectedLabel: 'Contraseña',
                expectedMessage: 'La contraseña es obligatoria',
            },
        ])(
            'valida en cliente ($expectedMessage) sin llamar al servicio y enfoca el primer campo inválido',
            async ({ email, firstName, lastName1, password, expectedLabel, expectedMessage }) => {
                const createUser = vi.fn<UsersService['createUser']>()
                const user = userEvent.setup()

                render(
                    <SecurityPage
                        session={MOCK_SESSION}
                        onBackToDashboard={vi.fn()}
                        onLogout={vi.fn()}
                        service={{ createRole: vi.fn() }}
                        userService={{ createUser }}
                    />,
                )
                await openUsersSection(user)

                if (email !== '') {
                    await user.type(screen.getByLabelText('Correo electrónico'), email)
                }
                if (firstName !== '') {
                    await user.type(screen.getByLabelText('Nombre'), firstName)
                }
                if (lastName1 !== '') {
                    await user.type(screen.getByLabelText('Primer apellido'), lastName1)
                }
                if (password !== '') {
                    await user.type(screen.getByLabelText('Contraseña'), password)
                }
                await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

                expect(screen.getByRole('alert')).toHaveTextContent(expectedMessage)
                const focusedField = screen.getByLabelText(expectedLabel)
                expect(focusedField).toHaveFocus()
                expect(focusedField).toHaveAttribute('aria-invalid', 'true')
                expect(createUser).not.toHaveBeenCalled()
            },
        )

        it.each([
            {
                error: new UserError('VALIDATION_ERROR', 'El formato del email no es válido.', {
                    backendCode: 'CONSTRAINT_VIOLATION',
                    status: 400,
                }),
                expectedText: 'El formato del email no es válido.',
            },
            {
                error: new UserError(
                    'UNAUTHORIZED',
                    'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
                    { backendCode: 'HTTP_401', status: 401 },
                ),
                expectedText: 'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
            },
            {
                error: new UserError('FORBIDDEN', 'No tienes permisos para crear usuarios.', {
                    backendCode: 'HTTP_403',
                    status: 403,
                }),
                expectedText: 'No tienes permisos para crear usuarios.',
            },
            {
                error: new UserError('CONFLICT', 'Ya existe un usuario para el email ana@kovra.es.', {
                    backendCode: 'SEGUR00006',
                    status: 409,
                }),
                expectedText: 'Ya existe un usuario para el email ana@kovra.es.',
            },
            {
                error: new UserError('SERVER_ERROR', 'No se pudo procesar la solicitud en este momento.', {
                    backendCode: 'SISTE00000',
                    status: 500,
                }),
                expectedText: 'No se pudo procesar la solicitud en este momento.',
            },
            {
                error: new Error('fallo inesperado'),
                expectedText: 'No se pudo crear el usuario en este momento. Inténtalo de nuevo.',
            },
        ])(
            'muestra error accesible ($expectedText) y mantiene operativo el formulario de alta de usuario',
            async ({ error, expectedText }) => {
                const createUser = vi.fn<UsersService['createUser']>().mockRejectedValue(error)
                const user = userEvent.setup()

                render(
                    <SecurityPage
                        session={MOCK_SESSION}
                        onBackToDashboard={vi.fn()}
                        onLogout={vi.fn()}
                        service={{ createRole: vi.fn() }}
                        userService={{ createUser }}
                    />,
                )
                await openUsersSection(user)

                const emailInput = screen.getByLabelText('Correo electrónico')
                await user.type(emailInput, 'ana@kovra.es')
                await user.type(screen.getByLabelText('Nombre'), 'Ana')
                await user.type(screen.getByLabelText('Primer apellido'), 'López')
                await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura1!')
                await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

                expect(await screen.findByRole('alert')).toHaveTextContent(expectedText)
                expect(emailInput).toHaveValue('ana@kovra.es')
                expect(emailInput).toBeEnabled()
                expect(screen.getByRole('button', { name: 'Crear usuario' })).toBeEnabled()
            },
        )

        it('mapea violations 400 del backend al campo correspondiente y muestra las no mapeadas en alerta global', async () => {
            const createUser = vi.fn<UsersService['createUser']>().mockRejectedValue(
                new UserError(
                    'VALIDATION_ERROR',
                    'El dominio del correo no está permitido. Política global rechazada.',
                    {
                        backendCode: 'CONSTRAINT_VIOLATION',
                        status: 400,
                        violations: [
                            {
                                field: 'persistUsuario.requestUsuario.emailDUsuario',
                                message: 'El dominio del correo no está permitido.',
                            },
                            {
                                field: 'persistUsuario.requestUsuario.reglaGlobal',
                                message: 'Política global rechazada.',
                            },
                        ],
                    },
                ),
            )
            const user = userEvent.setup()

            render(
                <SecurityPage
                    session={MOCK_SESSION}
                    onBackToDashboard={vi.fn()}
                    onLogout={vi.fn()}
                    service={{ createRole: vi.fn() }}
                    userService={{ createUser }}
                />,
            )
            await openUsersSection(user)

            const emailInput = screen.getByLabelText('Correo electrónico')
            await user.type(emailInput, 'ana@kovra.es')
            await user.type(screen.getByLabelText('Nombre'), 'Ana')
            await user.type(screen.getByLabelText('Primer apellido'), 'López')
            await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura1!')
            await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

            expect(
                await screen.findByText('El dominio del correo no está permitido.'),
            ).toBeInTheDocument()
            expect(emailInput).toHaveAttribute('aria-invalid', 'true')
            expect(emailInput).toHaveAttribute('aria-describedby', 'user-email-error')
            expect(screen.getByText('Política global rechazada.')).toHaveClass(
                'security-alert-error',
            )
            await waitFor(() => {
                expect(emailInput).toHaveFocus()
            })
        })
    })
})
