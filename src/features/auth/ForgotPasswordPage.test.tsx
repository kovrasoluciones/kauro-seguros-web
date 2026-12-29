import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthError } from '../../types/auth'
import type { AuthService } from '../../types/auth'
import { ForgotPasswordPage } from './ForgotPasswordPage'

function createDeferredPromise<T>() {
    let resolve!: (value: T) => void
    const promise = new Promise<T>((res) => {
        resolve = res
    })
    return { promise, resolve }
}

function createMockService(
    resetImpl: (email: string) => Promise<void> = () => Promise.resolve(),
) {
    const requestPasswordReset = vi.fn<(email: string) => Promise<void>>(resetImpl)
    const service: AuthService = {
        login: vi.fn<AuthService['login']>(),
        refreshToken: vi.fn<AuthService['refreshToken']>(),
        logout: vi.fn<AuthService['logout']>(),
        requestPasswordReset,
    }
    return { service, requestPasswordReset }
}

describe('ForgotPasswordPage', () => {
    it('envía un correo válido y muestra confirmación genérica sin revelar si la cuenta existe', async () => {
        const user = userEvent.setup()
        const { service, requestPasswordReset } = createMockService()
        const onBackToLogin = vi.fn()

        render(<ForgotPasswordPage onBackToLogin={onBackToLogin} service={service} />)

        await user.type(screen.getByLabelText('Correo electrónico'), 'usuario@kauroseguros.es')
        await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }))

        const confirmation = await screen.findByRole('status')
        expect(confirmation).toHaveTextContent(
            'Si existe una cuenta asociada a ese correo electrónico, recibirás en unos minutos las instrucciones para restablecer tu contraseña.',
        )
        expect(requestPasswordReset).toHaveBeenCalledTimes(1)
        expect(requestPasswordReset).toHaveBeenCalledWith('usuario@kauroseguros.es')

        await user.click(screen.getByRole('link', { name: 'Volver al inicio de sesión' }))
        expect(onBackToLogin).toHaveBeenCalledTimes(1)
    })

    it('muestra estado de carga y evita envíos duplicados mientras resuelve la solicitud', async () => {
        const user = userEvent.setup()
        const deferred = createDeferredPromise<void>()
        const { service, requestPasswordReset } = createMockService(() => deferred.promise)

        render(<ForgotPasswordPage onBackToLogin={vi.fn()} service={service} />)

        const emailInput = screen.getByLabelText('Correo electrónico')
        await user.type(emailInput, 'usuario@kauroseguros.es')
        await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }))

        const loadingButton = screen.getByRole('button', { name: 'Enviando solicitud...' })
        expect(loadingButton).toBeDisabled()
        expect(loadingButton).toHaveAttribute('aria-busy', 'true')
        expect(emailInput).toBeDisabled()

        await user.click(loadingButton)
        expect(requestPasswordReset).toHaveBeenCalledTimes(1)

        deferred.resolve(undefined)

        await waitFor(() => {
            expect(screen.getByRole('status')).toBeInTheDocument()
        })
    })

    it.each([
        {
            correo: '',
            mensajeEsperado: 'El correo electrónico es obligatorio',
        },
        {
            correo: 'correo-sin-formato',
            mensajeEsperado: 'Introduce un correo electrónico válido',
        },
    ])(
        'valida el correo en cliente ($correo) sin invocar el servicio y enfoca el campo',
        async ({ correo, mensajeEsperado }) => {
            const user = userEvent.setup()
            const { service, requestPasswordReset } = createMockService()

            render(<ForgotPasswordPage onBackToLogin={vi.fn()} service={service} />)

            const emailInput = screen.getByLabelText('Correo electrónico')
            if (correo !== '') {
                await user.type(emailInput, correo)
            }
            await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }))

            expect(screen.getByRole('alert')).toHaveTextContent(mensajeEsperado)
            expect(emailInput).toHaveAttribute('aria-invalid', 'true')
            expect(emailInput).toHaveFocus()
            expect(requestPasswordReset).not.toHaveBeenCalled()
        },
    )

    it.each([
        {
            error: new Error('fallo técnico'),
            expectedText:
                'No se pudo procesar la solicitud de recuperación en este momento. Inténtalo de nuevo.',
        },
        {
            error: new AuthError('SERVER_ERROR', 'Error temporal del servicio de recuperación.'),
            expectedText: 'Error temporal del servicio de recuperación.',
        },
    ])(
        'muestra error accesible ($expectedText) conservando el correo introducido',
        async ({ error, expectedText }) => {
            const user = userEvent.setup()
            const { service, requestPasswordReset } = createMockService(() =>
                Promise.reject(error),
            )

            render(<ForgotPasswordPage onBackToLogin={vi.fn()} service={service} />)

            const emailInput = screen.getByLabelText('Correo electrónico')
            await user.type(emailInput, 'usuario@kauroseguros.es')
            await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }))

            expect(await screen.findByRole('alert')).toHaveTextContent(expectedText)
            expect(requestPasswordReset).toHaveBeenCalledTimes(1)
            expect(emailInput).toHaveValue('usuario@kauroseguros.es')
            expect(emailInput).toBeEnabled()
            expect(screen.getByRole('button', { name: 'Enviar instrucciones' })).toBeEnabled()
        },
    )

    it('permite volver al inicio de sesión desde el formulario', async () => {
        const user = userEvent.setup()
        const onBackToLogin = vi.fn()
        const { service } = createMockService()

        render(<ForgotPasswordPage onBackToLogin={onBackToLogin} service={service} />)

        await user.click(screen.getByRole('link', { name: 'Volver al inicio de sesión' }))
        expect(onBackToLogin).toHaveBeenCalledTimes(1)
    })
})
