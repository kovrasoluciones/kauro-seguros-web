import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { authService } from './services/authService'

const SESSION_STORAGE_KEY = 'kauro.auth.session'

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const VALID_LOGIN_RESPONSE = {
  token: 'jwt.header.payload',
  nombreDUsuario: 'Laura',
  apellido1DUsuario: 'Gómez',
  apellido2DUsuario: 'Ruiz',
}

describe('App - flujo de autenticación integrado con API', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/login')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('permite iniciar sesión sin "Recordarme" y guarda el JWT en sessionStorage', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido al área privada' }),
    ).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/seguridad\/login$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          emailDUsuario: 'laura@kovra.es',
          passwordDUsuario: 'ClaveValida1!',
        }),
      }),
    )
    expect(window.location.pathname).toBe('/dashboard')
    expect(screen.getByText('Sesión temporal')).toBeInTheDocument()
    expect(screen.getAllByText('Laura Gómez Ruiz').length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    const stored = JSON.parse(window.sessionStorage.getItem(SESSION_STORAGE_KEY) ?? '{}')
    expect(stored.token).toBe('jwt.header.payload')
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('guarda la sesión persistente en localStorage cuando se marca "Recordarme"', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByLabelText('Recordarme'))
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido al área privada' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Sesión persistente ("Recordarme" activado)')).toBeInTheDocument()

    const stored = JSON.parse(window.localStorage.getItem(SESSION_STORAGE_KEY) ?? '{}')
    expect(stored.token).toBe('jwt.header.payload')
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('muestra mensaje del backend y no crea sesión ante un 401', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      mockJsonResponse(
        {
          codigoDError: 'SEGUR00000',
          mensajeDError: 'El correo o la contraseña no son correctos',
        },
        401,
      ),
    )

    const user = userEvent.setup()
    render(<App />)

    const emailInput = screen.getByLabelText('Correo electrónico')
    await user.type(emailInput, 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveIncorrecta1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos',
    )
    expect(emailInput).toHaveValue('laura@kovra.es')
    expect(window.location.pathname).toBe('/login')
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('permite cerrar sesión limpiando los almacenamientos y volviendo a /login', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('navega a recuperación de contraseña y permite volver al inicio de sesión', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }))

    expect(screen.getByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/recuperar-contrasena')

    await user.click(screen.getByRole('link', { name: 'Volver al inicio de sesión' }))

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
  })

  it('redirige a /login al intentar acceder a /dashboard sin sesión', async () => {
    window.history.replaceState(null, '', '/dashboard')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
    })
  })

  it('muestra estado de carga y evita múltiples llamadas al cerrar sesión', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))

    let resolveLogout!: () => void
    const logoutPromise = new Promise<void>((resolve) => {
      resolveLogout = resolve
    })
    const logoutSpy = vi.spyOn(authService, 'logout').mockReturnValue(logoutPromise)

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    const loadingLogoutButton = screen.getByRole('button', { name: 'Cerrando sesión...' })
    expect(loadingLogoutButton).toBeDisabled()
    expect(loadingLogoutButton).toHaveAttribute('aria-busy', 'true')

    await user.click(loadingLogoutButton)
    expect(logoutSpy).toHaveBeenCalledTimes(1)

    resolveLogout()

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('renderiza el isotipo de marca como decorativo en login, recuperación y dashboard', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))

    const user = userEvent.setup()
    const { container } = render(<App />)

    const loginMarks = container.querySelectorAll('svg.brand-mark')
    expect(loginMarks.length).toBeGreaterThanOrEqual(1)
    loginMarks.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
    })

    await user.click(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }))
    const forgotMarks = container.querySelectorAll('svg.brand-mark')
    expect(forgotMarks.length).toBeGreaterThanOrEqual(1)
    forgotMarks.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
    })

    await user.click(screen.getByRole('link', { name: 'Volver al inicio de sesión' }))
    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    const dashboardMark = container.querySelector('svg.dashboard-brand-mark')
    expect(dashboardMark).not.toBeNull()
    expect(dashboardMark).toHaveAttribute('aria-hidden', 'true')
  })
})
