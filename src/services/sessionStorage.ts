import type { AuthSession, StoredSessionMetadata } from '../types/auth'

const SESSION_STORAGE_KEY = 'kauro.auth.session'

let inMemorySession: AuthSession | null = null
let inMemoryToken: string | null = null

function isValidSessionMetadata(value: unknown): value is StoredSessionMetadata {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Partial<StoredSessionMetadata>
  const user = candidate.user

  if (typeof user !== 'object' || user === null) {
    return false
  }

  const isLastName2Valid = user.lastName2 === null || typeof user.lastName2 === 'string'

  return (
    typeof user.email === 'string' &&
    typeof user.name === 'string' &&
    typeof user.firstName === 'string' &&
    typeof user.lastName1 === 'string' &&
    isLastName2Valid &&
    typeof candidate.rememberMe === 'boolean' &&
    typeof candidate.authenticatedAt === 'string'
  )
}

function safeRemoveItem(storage: Storage): void {
  try {
    storage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function toStoredMetadata(session: StoredSessionMetadata): StoredSessionMetadata {
  return {
    user: {
      email: session.user.email,
      name: session.user.name,
      firstName: session.user.firstName,
      lastName1: session.user.lastName1,
      lastName2: session.user.lastName2,
    },
    rememberMe: session.rememberMe,
    authenticatedAt: session.authenticatedAt,
  }
}

function readMetadataFromStorage(storage: Storage): StoredSessionMetadata | null {
  let raw: string | null
  try {
    raw = storage.getItem(SESSION_STORAGE_KEY)
  } catch {
    return null
  }

  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isValidSessionMetadata(parsed)) {
      safeRemoveItem(storage)
      return null
    }

    const sanitized = toStoredMetadata(parsed)
    if (typeof parsed === 'object' && parsed !== null && 'token' in parsed) {
      try {
        storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sanitized))
      } catch {
        // Ignorar errores de almacenamiento
      }
    }

    return sanitized
  } catch {
    safeRemoveItem(storage)
    return null
  }
}

export function saveSession(session: AuthSession): void {
  inMemorySession = session
  inMemoryToken = session.token.trim() !== '' ? session.token : null

  const serializedMetadata = JSON.stringify(toStoredMetadata(session))

  try {
    if (session.rememberMe) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, serializedMetadata)
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, serializedMetadata)
      window.localStorage.removeItem(SESSION_STORAGE_KEY)
    }
  } catch {
    // Ignorar errores de almacenamiento (modo privado o cuota excedida)
  }
}

export function loadSession(): AuthSession | null {
  return inMemorySession
}

export function loadSessionMetadata(): StoredSessionMetadata | null {
  return readMetadataFromStorage(window.localStorage) ?? readMetadataFromStorage(window.sessionStorage)
}

export function getAuthToken(): string | null {
  return inMemoryToken
}

export function setAuthToken(token: string | null): void {
  const normalized = typeof token === 'string' && token.trim() !== '' ? token : null
  inMemoryToken = normalized
  if (inMemorySession !== null && normalized !== null) {
    inMemorySession = {
      ...inMemorySession,
      token: normalized,
    }
  }
}

export function clearSession(): void {
  inMemorySession = null
  inMemoryToken = null
  safeRemoveItem(window.localStorage)
  safeRemoveItem(window.sessionStorage)
}
