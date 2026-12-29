import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthError } from '../../types/auth'
import type { AuthService, AuthSession, LoginCredentials } from '../../types/auth'
import { LoginPage } from './LoginPage'

function createDeferredPromise<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

function createMockService(
  loginImpl: (credentials: LoginCredentials) => Promise<AuthSession>,
): {
  service: AuthService
  loginMock: ReturnType<typeof vi.fn<(credentials: LoginCredentials) => Promise<AuthSession>>>
} {
  const loginMock = vi.fn<(credentials: LoginCredentials) => Promise<AuthSession>>(loginImpl)
  const refreshTokenMock = vi.fn<() => Promise<string>>(() => Promise.resolve('jwt.renovado'))
  const logoutMock = vi.fn<() => Promise<void>>(() => Promise.resolve())
  const requestPasswordResetMock = vi.fn<(email: string) => Promise<void>>(() => Promise.resolve())

  return {
    service: {
      login: loginMock,
      refreshToken: refreshTokenMock,
      logout: logoutMock,
      requestPasswordReset: requestPasswordResetMock,
    },
    loginMock,
  }
}

const SAMPLE_SESSION: AuthSession = {
  token: 'jwt.header.signature',
  user: {
    email: 'usuario@kauroseguros.es',
    name: 'Laura Gómez Ruiz',
    firstName: 'Laura',
    lastName1: 'Gómez',
    lastName2: 'Ruiz',
  },
  rememberMe: false,
  authenticatedAt: '2026-12-26T05:00:00.000Z',
}

describe('LoginPage', () => {
  it('no muestra credenciales de demostración en pantalla', () => {
    const { service } = createMockService(() => Promise.resolve(SAMPLE_SESSION))

    render(
      <LoginPage
        service={service}
        onLoginSuccess={vi.fn()}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    expect(screen.queryByText(/Entorno simulado/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Credenciales de demostración')).not.toBeInTheDocument()
  })

  it.each([
    {
      caso: 'correo vacío',
      email: '',
      password: 'PasswordPrueba1!',
      expectedError: 'El correo electrónico es obligatorio',
      invalidField: 'email' as const,
    },
    {
      caso: 'correo sin formato',
      email: 'correo-sin-formato',
      password: 'PasswordPrueba1!',
      expectedError: 'Introduce un correo electrónico válido',
      invalidField: 'email' as const,
    },
    {
      caso: 'contraseña vacía',
      email: 'usuario@kauroseguros.es',
      password: '',
      expectedError: 'La contraseña es obligatoria',
      invalidField: 'password' as const,
    },
  ])(
    'valida en cliente ($caso) sin invocar el servicio',
    async ({ email, password, expectedError, invalidField }) => {
      const user = userEvent.setup()
      const { service, loginMock } = createMockService(() => Promise.resolve(SAMPLE_SESSION))
      const onLoginSuccess = vi.fn()
      const onNavigateForgotPassword = vi.fn()

      render(
        <LoginPage
          service={service}
          onLoginSuccess={onLoginSuccess}
          onNavigateForgotPassword={onNavigateForgotPassword}
        />,
      )

      const emailInput = screen.getByLabelText('Correo electrónico')
      const passwordInput = screen.getByLabelText('Contraseña')

      if (email) {
        await user.type(emailInput, email)
      }
      if (password) {
        await user.type(passwordInput, password)
      }

      await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

      expect(screen.getByRole('alert')).toHaveTextContent(expectedError)
      if (invalidField === 'email') {
        expect(emailInput).toHaveAttribute('aria-invalid', 'true')
        expect(emailInput).toHaveFocus()
      } else {
        expect(passwordInput).toHaveAttribute('aria-invalid', 'true')
        expect(passwordInput).toHaveFocus()
      }
      expect(loginMock).not.toHaveBeenCalled()
      expect(onLoginSuccess).not.toHaveBeenCalled()
    },
  )

  it('muestra ambos errores y enfoca el primer campo inválido cuando correo y contraseña están vacíos', async () => {
    const user = userEvent.setup()
    const { service, loginMock } = createMockService(() => Promise.resolve(SAMPLE_SESSION))
    const onLoginSuccess = vi.fn()

    render(
      <LoginPage
        service={service}
        onLoginSuccess={onLoginSuccess}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    const emailInput = screen.getByLabelText('Correo electrónico')
    const passwordInput = screen.getByLabelText('Contraseña')

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toHaveTextContent('El correo electrónico es obligatorio')
    expect(alerts[1]).toHaveTextContent('La contraseña es obligatoria')
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(passwordInput).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput).toHaveFocus()
    expect(loginMock).not.toHaveBeenCalled()
    expect(onLoginSuccess).not.toHaveBeenCalled()
  })

  it('muestra estado de carga y evita envíos duplicados mientras resuelve la autenticación', async () => {
    const user = userEvent.setup()
    const deferred = createDeferredPromise<AuthSession>()
    const { service, loginMock } = createMockService(() => deferred.promise)
    const onLoginSuccess = vi.fn()

    render(
      <LoginPage
        service={service}
        onLoginSuccess={onLoginSuccess}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'usuario@kauroseguros.es')
    await user.type(screen.getByLabelText('Contraseña'), 'PasswordPrueba1!')

    const submitButton = screen.getByRole('button', { name: 'Iniciar sesión' })
    await user.click(submitButton)

    const loadingButton = screen.getByRole('button', { name: 'Iniciando sesión...' })
    expect(loadingButton).toBeDisabled()
    expect(loadingButton).toHaveAttribute('aria-busy', 'true')

    await user.click(loadingButton)
    expect(loginMock).toHaveBeenCalledTimes(1)

    deferred.resolve(SAMPLE_SESSION)

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledWith(SAMPLE_SESSION)
    })
  })

  it.each([
    {
      caso: 'credenciales inválidas (401)',
      error: new AuthError('INVALID_CREDENTIALS', 'El correo o la contraseña no son correctos', {
        backendCode: 'SEGUR00000',
        status: 401,
      }),
    },
    {
      caso: 'error de validación del backend (400)',
      error: new AuthError('VALIDATION_ERROR', 'El formato del email no es válido.', {
        backendCode: 'CONSTRAINT_VIOLATION',
        status: 400,
      }),
    },
    {
      caso: 'error de red',
      error: new AuthError(
        'NETWORK_ERROR',
        'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.',
      ),
    },
    {
      caso: 'timeout',
      error: new AuthError(
        'TIMEOUT',
        'La solicitud ha tardado demasiado tiempo. Inténtalo de nuevo.',
      ),
    },
    {
      caso: 'error interno (500)',
      error: new AuthError('SERVER_ERROR', 'No se pudo procesar la solicitud en este momento.', {
        backendCode: 'SISTE00000',
        status: 500,
      }),
    },
  ])('muestra error y conserva el correo ante $caso', async ({ error }) => {
    const user = userEvent.setup()
    const { service, loginMock } = createMockService(() => Promise.reject(error))
    const onLoginSuccess = vi.fn()

    render(
      <LoginPage
        service={service}
        onLoginSuccess={onLoginSuccess}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    const emailInput = screen.getByLabelText('Correo electrónico')
    await user.type(emailInput, 'usuario@kauroseguros.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveIncorrecta1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(error.message)
    expect(loginMock).toHaveBeenCalledTimes(1)
    expect(emailInput).toHaveValue('usuario@kauroseguros.es')
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
    expect(onLoginSuccess).not.toHaveBeenCalled()
  })

  it('muestra error genérico ante un rechazo inesperado distinto de AuthError', async () => {
    const user = userEvent.setup()
    const { service, loginMock } = createMockService(() =>
      Promise.reject(new Error('Fallo inesperado')),
    )
    const onLoginSuccess = vi.fn()

    render(
      <LoginPage
        service={service}
        onLoginSuccess={onLoginSuccess}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    const emailInput = screen.getByLabelText('Correo electrónico')
    await user.type(emailInput, 'usuario@kauroseguros.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClavePrueba1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo iniciar sesión en este momento. Inténtalo de nuevo.',
    )
    expect(loginMock).toHaveBeenCalledTimes(1)
    expect(emailInput).toHaveValue('usuario@kauroseguros.es')
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
    expect(onLoginSuccess).not.toHaveBeenCalled()
  })

  it('envía la preferencia "Recordarme" según el estado de la casilla', async () => {
    const user = userEvent.setup()
    const { service, loginMock } = createMockService((credentials) =>
      Promise.resolve({ ...SAMPLE_SESSION, rememberMe: credentials.rememberMe }),
    )
    const onLoginSuccess = vi.fn()

    render(
      <LoginPage
        service={service}
        onLoginSuccess={onLoginSuccess}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'usuario@kauroseguros.es')
    await user.type(screen.getByLabelText('Contraseña'), 'PasswordPrueba1!')
    await user.click(screen.getByLabelText('Recordarme'))
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'usuario@kauroseguros.es',
        password: 'PasswordPrueba1!',
        rememberMe: true,
      })
    })
  })

  it('permite alternar la visibilidad de la contraseña', async () => {
    const user = userEvent.setup()
    const { service } = createMockService(() => Promise.resolve(SAMPLE_SESSION))

    render(
      <LoginPage
        service={service}
        onLoginSuccess={vi.fn()}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    const passwordInput = screen.getByLabelText('Contraseña')
    const toggleButton = screen.getByRole('button', { name: 'Mostrar contraseña' })

    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggleButton)

    expect(passwordInput).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))

    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('muestra el enlace "¿Olvidaste tu contraseña?" y llama al handler al activarlo', async () => {
    const user = userEvent.setup()
    const { service } = createMockService(() => Promise.resolve(SAMPLE_SESSION))
    const onNavigateForgotPassword = vi.fn()

    render(
      <LoginPage
        service={service}
        onLoginSuccess={vi.fn()}
        onNavigateForgotPassword={onNavigateForgotPassword}
      />,
    )

    const forgotLink = screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' })
    expect(forgotLink).toBeInTheDocument()

    await user.click(forgotLink)
    expect(onNavigateForgotPassword).toHaveBeenCalledTimes(1)
  })

  it('mapea violations 400 del backend al campo correspondiente y muestra las no mapeadas en la alerta global', async () => {
    const user = userEvent.setup()
    const error = new AuthError(
      'VALIDATION_ERROR',
      'El correo no es válido en el servidor. Error general del formulario.',
      {
        backendCode: 'CONSTRAINT_VIOLATION',
        status: 400,
        violations: [
          {
            field: 'login.requestLogin.emailDUsuario',
            message: 'El correo no es válido en el servidor.',
          },
          {
            field: 'login.requestLogin.campoDesconocido',
            message: 'Error general del formulario.',
          },
        ],
      },
    )
    const { service } = createMockService(() => Promise.reject(error))

    render(
      <LoginPage
        service={service}
        onLoginSuccess={vi.fn()}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    const emailInput = screen.getByLabelText('Correo electrónico')
    await user.type(emailInput, 'usuario@kauroseguros.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByText('El correo no es válido en el servidor.')).toBeInTheDocument()
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput).toHaveAttribute('aria-describedby', 'login-email-error')
    expect(screen.getByText('Error general del formulario.')).toHaveClass('auth-alert')
    await waitFor(() => {
      expect(emailInput).toHaveFocus()
    })
  })

  it('no muestra alerta global cuando todas las violations 400 se mapean a campos visibles', async () => {
    const user = userEvent.setup()
    const error = new AuthError('VALIDATION_ERROR', 'El correo no es válido en el servidor.', {
      backendCode: 'CONSTRAINT_VIOLATION',
      status: 400,
      violations: [
        {
          field: 'login.requestLogin.emailDUsuario',
          message: 'El correo no es válido en el servidor.',
        },
      ],
    })
    const { service } = createMockService(() => Promise.reject(error))

    const { container } = render(
      <LoginPage
        service={service}
        onLoginSuccess={vi.fn()}
        onNavigateForgotPassword={vi.fn()}
      />,
    )

    const emailInput = screen.getByLabelText('Correo electrónico')
    await user.type(emailInput, 'usuario@kauroseguros.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByText('El correo no es válido en el servidor.')).toBeInTheDocument()
    expect(container.querySelector('.auth-alert')).toBeNull()
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => {
      expect(emailInput).toHaveFocus()
    })
  })

  it('muestra el aviso de sesión expirada con role status y lo descarta al editar un campo', async () => {
    const user = userEvent.setup()
    const onDismissNotice = vi.fn()
    const { service } = createMockService(() => Promise.resolve(SAMPLE_SESSION))

    render(
      <LoginPage
        service={service}
        onLoginSuccess={vi.fn()}
        onNavigateForgotPassword={vi.fn()}
        notice="Tu sesión ha expirado. Vuelve a iniciar sesión."
        onDismissNotice={onDismissNotice}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Tu sesión ha expirado. Vuelve a iniciar sesión.',
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'a')
    expect(onDismissNotice).toHaveBeenCalled()
  })
})
