import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { authService } from './services/authService'
import { clearSession, getAuthToken, loadSession, saveSession } from './services/sessionStorage'

const SESSION_STORAGE_KEY = 'kauro.auth.session'

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function createFakeJwt(groups: string[]): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ sub: 'laura@kovra.es', groups })}.sig`
}

const VALID_LOGIN_RESPONSE = {
  token: 'jwt.header.payload',
  nombreDUsuario: 'Laura',
  apellido1DUsuario: 'Gómez',
  apellido2DUsuario: 'Ruiz',
}

describe('App - flujo de autenticación integrado con API', () => {
  beforeEach(() => {
    clearSession()
    window.localStorage.clear()
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/login')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('permite iniciar sesión sin "Recordarme" manteniendo el JWT solo en memoria', async () => {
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
        credentials: 'include',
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

    expect(getAuthToken()).toBe('jwt.header.payload')
    const rawSession = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    expect(rawSession).not.toBeNull()
    expect(rawSession).not.toContain('jwt.header.payload')
    expect(rawSession).not.toContain('"token"')
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('guarda solo metadatos en localStorage cuando se marca "Recordarme" y mantiene el JWT en memoria', async () => {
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

    expect(getAuthToken()).toBe('jwt.header.payload')
    const rawLocal = window.localStorage.getItem(SESSION_STORAGE_KEY)
    expect(rawLocal).not.toBeNull()
    expect(rawLocal).not.toContain('jwt.header.payload')
    expect(rawLocal).not.toContain('"token"')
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
    expect(getAuthToken()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('cierra sesión invocando POST /api/seguridad/logout con credentials include y limpia el estado', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/seguridad\/logout$/),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
    expect(window.location.pathname).toBe('/login')
    expect(getAuthToken()).toBeNull()
    expect(loadSession()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('limpia la sesión en memoria y redirige a /login aunque POST /api/seguridad/logout falle por red', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expect(getAuthToken()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('navega a recuperación de contraseña, envía la solicitud y permite volver al inicio de sesión', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }))

    expect(screen.getByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/recuperar-contrasena')

    await user.type(screen.getByLabelText('Correo electrónico'), 'usuario@kauroseguros.es')
    await user.click(screen.getByRole('button', { name: 'Enviar instrucciones' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Si existe una cuenta asociada a ese correo electrónico',
    )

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
    expect(getAuthToken()).toBeNull()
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

  it('permite a un usuario con ROLGESSEGU acceder a /seguridad, crear un rol y volver al dashboard', async () => {
    const adminToken = createFakeJwt(['ROLGESSEGU'])
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse({ ...VALID_LOGIN_RESPONSE, token: adminToken }, 200))
      .mockResolvedValueOnce(
        mockJsonResponse({ codigoDRol: 'ROLNUEVO00', descripcionDRol: 'NUEVO ROL' }, 201),
      )

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    const securityLink = screen.getByRole('link', { name: 'Acceder a Seguridad' })
    expect(securityLink).toBeInTheDocument()

    await user.click(securityLink)
    expect(await screen.findByRole('heading', { name: 'Módulo de Seguridad' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/seguridad')

    await user.type(screen.getByLabelText('Código de rol'), 'rolnuevo00')
    await user.type(screen.getByLabelText('Descripción del rol'), 'Nuevo rol')
    await user.click(screen.getByRole('button', { name: 'Crear rol' }))

    expect(await screen.findByRole('status')).toHaveTextContent('ROLNUEVO00')
    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/seguridad\/persistrol$/),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({
          Authorization: `Bearer ${adminToken}`,
        }),
        body: JSON.stringify({
          codigoDRol: 'ROLNUEVO00',
          descripcionDRol: 'Nuevo rol',
        }),
      }),
    )

    await user.click(screen.getByRole('link', { name: 'Volver al dashboard' }))
    expect(screen.getByRole('heading', { name: 'Bienvenido al área privada' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')
  })

  it('oculta la tarjeta de Seguridad y redirige /seguridad a /dashboard sin rol autorizado', async () => {
    const consultToken = createFakeJwt(['ROLCONSULT'])
    saveSession({
      token: consultToken,
      user: {
        email: 'laura@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
      },
      rememberMe: false,
      authenticatedAt: '2026-12-28T12:00:00.000Z',
    })
    window.history.replaceState(null, '', '/seguridad')

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Bienvenido al área privada' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Acceder a Seguridad' })).not.toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe('/dashboard')
    })
  })

  it('permite a un usuario con ROLBYADMIN crear un nuevo usuario desde /seguridad', async () => {
    const adminToken = createFakeJwt(['ROLBYADMIN'])
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      mockJsonResponse(
        {
          emailDUsuario: 'ana@kovra.es',
          nombreDUsuario: 'ANA',
          apellido1DUsuario: 'LÓPEZ',
          apellido2DUsuario: null,
        },
        201,
      ),
    )

    saveSession({
      token: adminToken,
      user: {
        email: 'admin@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
      },
      rememberMe: false,
      authenticatedAt: '2026-12-28T12:00:00.000Z',
    })
    window.history.replaceState(null, '', '/seguridad')

    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /Alta de usuarios/i }))
    expect(await screen.findByRole('heading', { name: 'Alta de usuario' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Correo electrónico'), 'ANA@Kovra.ES')
    await user.type(screen.getByLabelText('Nombre'), 'Ana')
    await user.type(screen.getByLabelText('Primer apellido'), 'López')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveSegura1!')
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    const statusBanner = await screen.findByRole('status')
    expect(statusBanner).toHaveTextContent('ANA LÓPEZ')
    expect(statusBanner).toHaveTextContent('ana@kovra.es')
    expect(statusBanner).not.toHaveTextContent('ClaveSegura1!')
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/seguridad\/persistusuario$/),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({
          Authorization: `Bearer ${adminToken}`,
        }),
        body: JSON.stringify({
          emailDUsuario: 'ana@kovra.es',
          passwordDUsuario: 'ClaveSegura1!',
          nombreDUsuario: 'Ana',
          apellido1DUsuario: 'López',
          apellido2DUsuario: null,
        }),
      }),
    )
  })

  it('renueva automáticamente el JWT ante un 401 en petición protegida y reintenta la operación', async () => {
    const expiredToken = createFakeJwt(['ROLGESSEGU'])
    const freshToken = createFakeJwt(['ROLGESSEGU'])
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse({ codigoDError: 'SEGUR00004', mensajeDError: 'Token expirado.' }, 401))
      .mockResolvedValueOnce(mockJsonResponse({ token: freshToken }, 200))
      .mockResolvedValueOnce(mockJsonResponse({ codigoDRol: 'ROLNUEVO00', descripcionDRol: 'NUEVO ROL' }, 201))

    saveSession({
      token: expiredToken,
      user: {
        email: 'laura@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
      },
      rememberMe: true,
      authenticatedAt: '2026-12-29T05:00:00.000Z',
    })
    window.history.replaceState(null, '', '/seguridad')

    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText('Código de rol'), 'ROLNUEVO00')
    await user.type(screen.getByLabelText('Descripción del rol'), 'Nuevo rol')
    await user.click(screen.getByRole('button', { name: 'Crear rol' }))

    expect(await screen.findByRole('status')).toHaveTextContent('ROLNUEVO00')
    expect(fetchSpy).toHaveBeenCalledTimes(3)
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/api\/seguridad\/refresh$/),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    )
    expect(fetchSpy).toHaveBeenNthCalledWith(
      3,
      expect.stringMatching(/\/api\/seguridad\/persistrol$/),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: `Bearer ${freshToken}` }),
      }),
    )
    expect(getAuthToken()).toBe(freshToken)
  })

  it('limpia la sesión y redirige a /login sin bucle cuando /refresh devuelve 401 SEGUR00004', async () => {
    const adminToken = createFakeJwt(['ROLGESSEGU'])
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse({ codigoDError: 'SEGUR00004', mensajeDError: 'Sesión expirada.' }, 401),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          { codigoDError: 'SEGUR00004', mensajeDError: 'Intento de acceso inválido.' },
          401,
        ),
      )

    saveSession({
      token: adminToken,
      user: {
        email: 'laura@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
      },
      rememberMe: true,
      authenticatedAt: '2026-12-28T12:00:00.000Z',
    })
    window.history.replaceState(null, '', '/seguridad')

    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText('Código de rol'), 'ROLNUEVO00')
    await user.type(screen.getByLabelText('Descripción del rol'), 'Nuevo rol')
    await user.click(screen.getByRole('button', { name: 'Crear rol' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Tu sesión ha expirado. Vuelve a iniciar sesión.',
    )
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
    })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
    expect(getAuthToken()).toBeNull()
    expect(loadSession()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()

    fetchSpy.mockResolvedValueOnce(mockJsonResponse(VALID_LOGIN_RESPONSE, 200))
    await user.type(screen.getByLabelText('Correo electrónico'), 'laura@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido al área privada' }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')
  })

  it('restaura la sesión en memoria al recargar la página mediante /refresh y muestra la vista centrada de carga', async () => {
    const restoredToken = createFakeJwt(['ROLGESSEGU'])
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        user: {
          email: 'laura@kovra.es',
          name: 'Laura Gómez Ruiz',
          firstName: 'Laura',
          lastName1: 'Gómez',
          lastName2: 'Ruiz',
        },
        rememberMe: false,
        authenticatedAt: '2026-12-29T05:00:00.000Z',
      }),
    )
    window.history.replaceState(null, '', '/dashboard')

    let resolveRefresh!: (response: Response) => void
    const refreshPromise = new Promise<Response>((resolve) => {
      resolveRefresh = resolve
    })
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(refreshPromise)

    const { container } = render(<App />)

    const main = container.querySelector('main.session-restore-shell')
    expect(main).not.toBeNull()
    expect(main).not.toHaveClass('auth-shell')
    expect(main).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Restaurando sesión...')
    expect(container.querySelector('.session-restore-spinner')).toHaveAttribute(
      'aria-hidden',
      'true',
    )

    resolveRefresh(mockJsonResponse({ token: restoredToken }, 200))

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido al área privada' }),
    ).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/seguridad\/refresh$/),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    )
    expect(getAuthToken()).toBe(restoredToken)
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toContain(restoredToken)
  })

  it('no repuebla el token en memoria si un /refresh en vuelo resuelve después de cerrar sesión', async () => {
    const expiredToken = createFakeJwt(['ROLGESSEGU'])
    const freshToken = createFakeJwt(['ROLGESSEGU'])
    let resolveRefresh!: (response: Response) => void
    const refreshPromise = new Promise<Response>((resolve) => {
      resolveRefresh = resolve
    })

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse({ codigoDError: 'SEGUR00004' }, 401))
      .mockReturnValueOnce(refreshPromise)
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    saveSession({
      token: expiredToken,
      user: {
        email: 'laura@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
      },
      rememberMe: true,
      authenticatedAt: '2026-12-29T07:00:00.000Z',
    })
    window.history.replaceState(null, '', '/seguridad')

    const user = userEvent.setup()
    render(<App />)

    await user.type(await screen.findByLabelText('Código de rol'), 'ROLNUEVO00')
    await user.type(screen.getByLabelText('Descripción del rol'), 'Nuevo rol')
    await user.click(screen.getByRole('button', { name: 'Crear rol' }))

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(getAuthToken()).toBeNull()
    expect(loadSession()).toBeNull()

    resolveRefresh(mockJsonResponse({ token: freshToken }, 200))

    await waitFor(() => {
      expect(getAuthToken()).toBeNull()
      expect(loadSession()).toBeNull()
      expect(window.location.pathname).toBe('/login')
    })
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.queryByText('Tu sesión ha expirado. Vuelve a iniciar sesión.')).not.toBeInTheDocument()
  })

  it('limpia metadatos y redirige a /login si falla la restauración mediante /refresh al recargar', async () => {
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        user: {
          email: 'laura@kovra.es',
          name: 'Laura Gómez Ruiz',
          firstName: 'Laura',
          lastName1: 'Gómez',
          lastName2: 'Ruiz',
        },
        rememberMe: true,
        authenticatedAt: '2026-12-29T05:00:00.000Z',
      }),
    )
    window.history.replaceState(null, '', '/dashboard')

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      mockJsonResponse(
        { codigoDError: 'SEGUR00004', mensajeDError: 'Intento de acceso inválido.' },
        401,
      ),
    )

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
    })
    expect(getAuthToken()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('resuelve /recuperar-contrasena directamente tras una recarga sin redirigir a /login', () => {
    window.history.replaceState(null, '', '/recuperar-contrasena')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/recuperar-contrasena')
  })

  it('permite iniciar sesión con ROLBYADMIN y navegar entre /dashboard y /seguridad mediante popstate', async () => {
    const adminToken = createFakeJwt(['ROLBYADMIN'])
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      mockJsonResponse({ ...VALID_LOGIN_RESPONSE, token: adminToken }, 200),
    )

    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@kovra.es')
    await user.type(screen.getByLabelText('Contraseña'), 'ClaveValida1!')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Bienvenido al área privada' })
    await user.click(screen.getByRole('link', { name: 'Acceder a Seguridad' }))
    expect(await screen.findByRole('heading', { name: 'Módulo de Seguridad' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/seguridad')

    act(() => {
      window.history.replaceState(null, '', '/dashboard')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(await screen.findByRole('heading', { name: 'Bienvenido al área privada' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')

    act(() => {
      window.history.replaceState(null, '', '/seguridad')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(await screen.findByRole('heading', { name: 'Módulo de Seguridad' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/seguridad')
  })

  it('bloquea la navegación popstate hacia /seguridad sin rol autorizado y sin sesión', async () => {
    const consultToken = createFakeJwt(['ROLCONSULT'])
    saveSession({
      token: consultToken,
      user: {
        email: 'consulta@kovra.es',
        name: 'Laura Gómez Ruiz',
        firstName: 'Laura',
        lastName1: 'Gómez',
        lastName2: 'Ruiz',
      },
      rememberMe: false,
      authenticatedAt: '2026-12-29T06:00:00.000Z',
    })
    window.history.replaceState(null, '', '/dashboard')

    const { unmount } = render(<App />)
    expect(screen.getByRole('heading', { name: 'Bienvenido al área privada' })).toBeInTheDocument()

    act(() => {
      window.history.replaceState(null, '', '/seguridad')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(await screen.findByRole('heading', { name: 'Bienvenido al área privada' })).toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe('/dashboard')
    })

    unmount()
    clearSession()
    window.history.replaceState(null, '', '/login')

    render(<App />)
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()

    act(() => {
      window.history.replaceState(null, '', '/seguridad')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
    })
  })

  it('redirige a /login al intentar acceder a /seguridad sin sesión activa', async () => {
    window.history.replaceState(null, '', '/seguridad')
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe('/login')
    })
  })
})
