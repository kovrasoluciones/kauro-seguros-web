import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession, StoredSessionMetadata } from '../types/auth'
import {
  clearSession,
  getAuthToken,
  loadSession,
  loadSessionMetadata,
  saveSession,
  setAuthToken,
} from './sessionStorage'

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

function toMetadata(session: AuthSession): StoredSessionMetadata {
  return {
    user: session.user,
    rememberMe: session.rememberMe,
    authenticatedAt: session.authenticatedAt,
  }
}

describe('sessionStorage', () => {
  beforeEach(() => {
    clearSession()
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mantiene el JWT solo en memoria y guarda únicamente metadatos en localStorage cuando rememberMe es true', () => {
    const previousSession = createSampleSession({ rememberMe: false, token: 'old.token' })
    saveSession(previousSession)

    const session = createSampleSession({ rememberMe: true, token: 'jwt.memoria.local' })
    saveSession(session)

    expect(loadSession()).toEqual(session)
    expect(getAuthToken()).toBe('jwt.memoria.local')

    const rawLocal = window.localStorage.getItem(SESSION_STORAGE_KEY)
    expect(rawLocal).not.toBeNull()
    expect(rawLocal).not.toContain('jwt.memoria.local')
    expect(rawLocal).not.toContain('"token"')
    expect(JSON.parse(rawLocal!)).toEqual(toMetadata(session))
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('mantiene el JWT solo en memoria y guarda únicamente metadatos en sessionStorage cuando rememberMe es false', () => {
    const previousSession = createSampleSession({ rememberMe: true, token: 'old.token' })
    saveSession(previousSession)

    const session = createSampleSession({ rememberMe: false, token: 'jwt.memoria.temp' })
    saveSession(session)

    expect(loadSession()).toEqual(session)
    expect(getAuthToken()).toBe('jwt.memoria.temp')

    const rawSession = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    expect(rawSession).not.toBeNull()
    expect(rawSession).not.toContain('jwt.memoria.temp')
    expect(rawSession).not.toContain('"token"')
    expect(JSON.parse(rawSession!)).toEqual(toMetadata(session))
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('loadSession no recupera tokens desde localStorage ni sessionStorage', () => {
    const session = createSampleSession({ rememberMe: true })
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))

    expect(loadSession()).toBeNull()
    expect(getAuthToken()).toBeNull()
  })

  it('loadSessionMetadata lee metadatos desde localStorage y limpia cualquier campo token heredado', () => {
    const session = createSampleSession({ rememberMe: true, token: 'legacy.jwt.token' })
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))

    expect(loadSessionMetadata()).toEqual(toMetadata(session))
    const sanitizedRaw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    expect(sanitizedRaw).not.toContain('legacy.jwt.token')
    expect(sanitizedRaw).not.toContain('"token"')
  })

  it('prioriza localStorage sobre sessionStorage si ambos contienen metadatos válidos', () => {
    const localSession = createSampleSession({ rememberMe: true, token: 'local.token' })
    const tempSession = createSampleSession({ rememberMe: false, token: 'session.token' })
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toMetadata(localSession)))
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toMetadata(tempSession)))

    expect(loadSessionMetadata()).toEqual(toMetadata(localSession))
  })

  it('hace fallback a sessionStorage cuando localStorage está vacío', () => {
    const tempSession = createSampleSession({ rememberMe: false })
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toMetadata(tempSession)))

    expect(loadSessionMetadata()).toEqual(toMetadata(tempSession))
  })

  it('devuelve null y elimina la clave si localStorage contiene JSON corrupto', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')

    expect(loadSessionMetadata()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('limpia JSON corrupto en localStorage y hace fallback a los metadatos válidos de sessionStorage', () => {
    const tempSession = createSampleSession({ rememberMe: false, token: 'session.valid.token' })
    window.localStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toMetadata(tempSession)))

    expect(loadSessionMetadata()).toEqual(toMetadata(tempSession))
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('devuelve null y elimina la clave si sessionStorage contiene JSON corrupto', () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, '{json-invalido')

    expect(loadSessionMetadata()).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it.each([
    {
      caso: 'sin objeto user',
      payload: { rememberMe: true, authenticatedAt: '2026-12-26T05:00:00.000Z' },
    },
    {
      caso: 'lastName2 numérico',
      payload: {
        ...toMetadata(createSampleSession()),
        user: {
          email: 'usuario@kauroseguros.es',
          name: 'Laura Gómez',
          firstName: 'Laura',
          lastName1: 'Gómez',
          lastName2: 123,
        },
      },
    },
    {
      caso: 'rememberMe no booleano',
      payload: {
        ...toMetadata(createSampleSession()),
        rememberMe: 'true',
      },
    },
  ])('devuelve null y elimina la clave ante metadatos inválidos ($caso)', ({ payload }) => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload))

    expect(loadSessionMetadata()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('devuelve null en loadSessionMetadata si getItem lanza excepción', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    expect(loadSessionMetadata()).toBeNull()
    expect(getAuthToken()).toBeNull()
  })

  it('mantiene la sesión en memoria aunque setItem lance excepción', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    const session = createSampleSession({ token: 'jwt.en.memoria' })
    expect(() => saveSession(session)).not.toThrow()
    expect(loadSession()).toEqual(session)
    expect(getAuthToken()).toBe('jwt.en.memoria')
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

    expect(loadSessionMetadata()).toBeNull()
  })

  it('setAuthToken mantiene sincronizados el token y la sesión en memoria sin escribirlos en Storage', () => {
    const session = createSampleSession({ rememberMe: true, token: 'jwt.inicial' })
    saveSession(session)

    setAuthToken('jwt.renovado')

    expect(getAuthToken()).toBe('jwt.renovado')
    expect(loadSession()?.token).toBe('jwt.renovado')
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).not.toContain('jwt.renovado')
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()

    setAuthToken('   ')
    expect(getAuthToken()).toBeNull()
    expect(loadSession()).toBeNull()

    saveSession(session)
    setAuthToken(null)
    expect(getAuthToken()).toBeNull()
    expect(loadSession()).toBeNull()

    setAuthToken('jwt.huerfano')
    expect(getAuthToken()).toBeNull()
    expect(loadSession()).toBeNull()
  })

  it('clearSession limpia la sesión en memoria y ambos almacenamientos', () => {
    const session = createSampleSession({ rememberMe: true, token: 'jwt.activo' })
    saveSession(session)
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toMetadata(session)))

    clearSession()

    expect(loadSession()).toBeNull()
    expect(getAuthToken()).toBeNull()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })
})
