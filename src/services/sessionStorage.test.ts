import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../types/auth'
import { clearSession, getAuthToken, loadSession, saveSession } from './sessionStorage'

const SESSION_STORAGE_KEY = 'kauro.auth.session'

function createSampleSession(overrides: Partial<AuthSession> = {}): AuthSession {
  return {
    token: 'jwt.header.signature',
    user: {
      email: 'usuario@kauroseguros.es',
      name: 'Laura Gómez Ruiz',
      firstName: 'Laura',
      lastName1: 'Gómez',
      lastName2: 'Ruiz',
    },
    rememberMe: true,
    authenticatedAt: '2026-12-26T05:00:00.000Z',
    ...overrides,
  }
}

describe('sessionStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('guarda en localStorage cuando rememberMe es true y limpia sessionStorage', () => {
    const previousSession = createSampleSession({ rememberMe: false, token: 'old.token' })
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(previousSession))

    const session = createSampleSession({ rememberMe: true })
    saveSession(session)

    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBe(JSON.stringify(session))
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('guarda en sessionStorage cuando rememberMe es false y limpia localStorage', () => {
    const previousSession = createSampleSession({ rememberMe: true, token: 'old.token' })
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(previousSession))

    const session = createSampleSession({ rememberMe: false })
    saveSession(session)

    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe(JSON.stringify(session))
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('lee la sesión desde localStorage cuando existe', () => {
    const session = createSampleSession({ rememberMe: true })
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))

    expect(loadSession()).toEqual(session)
  })

  it('prioriza localStorage sobre sessionStorage si ambos contienen sesión válida', () => {
    const localSession = createSampleSession({ rememberMe: true, token: 'local.token' })
    const tempSession = createSampleSession({ rememberMe: false, token: 'session.token' })
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(localSession))
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(tempSession))

    expect(loadSession()).toEqual(localSession)
  })

  it('hace fallback a sessionStorage cuando localStorage está vacío', () => {
    const tempSession = createSampleSession({ rememberMe: false })
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(tempSession))

    expect(loadSession()).toEqual(tempSession)
  })

  it('devuelve null y elimina la clave si localStorage contiene JSON corrupto', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')

    expect(loadSession()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('limpia JSON corrupto en localStorage y hace fallback a la sesión válida de sessionStorage', () => {
    const tempSession = createSampleSession({ rememberMe: false, token: 'session.valid.token' })
    window.localStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(tempSession))

    expect(loadSession()).toEqual(tempSession)
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('devuelve null y elimina la clave si sessionStorage contiene JSON corrupto', () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')

    expect(loadSession()).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it.each([
    {
      caso: 'token vacío',
      payload: createSampleSession({ token: '   ' }),
    },
    {
      caso: 'sin objeto user',
      payload: { token: 'jwt.ok', rememberMe: true, authenticatedAt: '2026-12-26T05:00:00.000Z' },
    },
    {
      caso: 'lastName2 numérico',
      payload: {
        ...createSampleSession(),
        user: {
          email: 'usuario@kauroseguros.es',
          name: 'Laura Gómez',
          firstName: 'Laura',
          lastName1: 'Gómez',
          lastName2: 123,
        },
      },
    },
  ])('devuelve null y elimina la clave ante estructura inválida ($caso)', ({ payload }) => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload))

    expect(loadSession()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('devuelve null en loadSession y getAuthToken si getItem lanza excepción', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    expect(loadSession()).toBeNull()
    expect(getAuthToken()).toBeNull()
  })

  it('no lanza excepción en saveSession si setItem lanza excepción', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    expect(() => saveSession(createSampleSession())).not.toThrow()
  })

  it('no lanza excepción en clearSession si removeItem lanza excepción', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    expect(() => clearSession()).not.toThrow()
  })

  it('devuelve null sin lanzar aunque removeItem falle al limpiar JSON corrupto', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    expect(loadSession()).toBeNull()
  })

  it('getAuthToken devuelve el token activo o null si no hay sesión', () => {
    expect(getAuthToken()).toBeNull()

    const session = createSampleSession({ rememberMe: true, token: 'jwt.activo.123' })
    saveSession(session)

    expect(getAuthToken()).toBe('jwt.activo.123')
  })

  it('clearSession elimina la sesión de localStorage y sessionStorage', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(createSampleSession()))
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(createSampleSession({ rememberMe: false })),
    )

    clearSession()

    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })
})
