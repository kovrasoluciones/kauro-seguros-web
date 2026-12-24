import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { DEMO_CREDENTIALS } from './services/authService'

const SESSION_STORAGE_KEY = 'kauro.auth.session'

describe('App - flujo de autenticación', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/login')
  })

  it('permite iniciar sesión sin "Recordarme" y redirige al dashboard como sesión temporal', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), DEMO_CREDENTIALS.email)
    await user.type(screen.getByLabelText('Contraseña'), DEMO_CREDENTIALS.password)
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByRole(
        'heading',
        { name: 'Bienvenido al área privada' },
        { timeout: 2500 },
      ),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/dashboard')
    expect(screen.getByText('Sesión temporal')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('guarda la sesión persistente en localStorage cuando se marca "Recordarme"', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), DEMO_CREDENTIALS.email)
    await user.type(screen.getByLabelText('Contraseña'), DEMO_CREDENTIALS.password)
    await user.click(screen.getByLabelText('Recordarme'))
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(
      await screen.findByRole(
        'heading',
        { name: 'Bienvenido al área privada' },
        { timeout: 2500 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Sesión persistente ("Recordarme" activado)')).toBeInTheDocument()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('permite cerrar sesión limpiando los almacenamientos y volviendo a /login', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Correo electrónico'), DEMO_CREDENTIALS.email)
    await user.type(screen.getByLabelText('Contraseña'), DEMO_CREDENTIALS.password)
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole(
      'heading',
      { name: 'Bienvenido al área privada' },
      { timeout: 2500 },
    )

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión' }, { timeout: 2500 }),
    ).toBeInTheDocument()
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
})
