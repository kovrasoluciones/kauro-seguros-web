import { describe, expect, it, vi } from 'vitest'
import { HttpError, createHttpClient, parseApiError, resolveApiBaseUrl } from './httpClient'

describe('httpClient', () => {
  describe('resolveApiBaseUrl', () => {
    it('elimina barras finales sobrantes en una URL válida', () => {
      expect(resolveApiBaseUrl('http://localhost:8080///', false)).toBe('http://localhost:8080')
    })

    it('usa fallback local únicamente en desarrollo cuando falta la variable', () => {
      expect(resolveApiBaseUrl(undefined, true)).toBe('http://localhost:8080')
      expect(resolveApiBaseUrl('   ', true)).toBe('http://localhost:8080')
    })

    it('lanza CONFIG_ERROR en producción cuando falta la variable', () => {
      expect(() => resolveApiBaseUrl(undefined, false)).toThrow(HttpError)
      expect(() => resolveApiBaseUrl('   ', false)).toThrow(
        'La URL base de la API (VITE_API_BASE_URL) no está configurada.',
      )
    })

    it('rechaza valores literales "undefined" o "null"', () => {
      expect(() => resolveApiBaseUrl('undefined', true)).toThrow(HttpError)
      expect(() => resolveApiBaseUrl('null', false)).toThrow(HttpError)
    })

    it('rechaza URLs con formato inválido', () => {
      expect(() => resolveApiBaseUrl('localhost:8080', false)).toThrow(HttpError)
      expect(() => resolveApiBaseUrl('http://', false)).toThrow(HttpError)
      expect(() => resolveApiBaseUrl('https://api.kauro.es /v1', false)).toThrow(HttpError)
      expect(() => resolveApiBaseUrl('/api/undefined', false)).toThrow(HttpError)
      expect(() => resolveApiBaseUrl('/api/null', false)).toThrow(HttpError)
    })
  })

  describe('parseApiError', () => {
    it('prioriza codigoDError y mensajeDError de ResponseError', () => {
      const parsed = parseApiError(401, {
        codigoDError: 'SEGUR00000',
        mensajeDError: 'El correo o la contraseña no son correctos',
      })

      expect(parsed).toEqual({
        code: 'SEGUR00000',
        message: 'El correo o la contraseña no son correctos',
        violations: [],
      })
    })

    it('concatena mensajes únicos de violations en errores 400', () => {
      const parsed = parseApiError(400, {
        title: 'Constraint Violation',
        status: 400,
        violations: [
          { field: 'login.requestLogin.emailDUsuario', message: 'El email no es válido.' },
          { field: 'login.requestLogin.passwordDUsuario', message: 'La contraseña es obligatoria.' },
          { field: 'login.requestLogin.other', message: 'El email no es válido.' },
        ],
      })

      expect(parsed.code).toBe('CONSTRAINT_VIOLATION')
      expect(parsed.message).toBe('El email no es válido. La contraseña es obligatoria.')
      expect(parsed.violations).toHaveLength(3)
    })

    it('devuelve mensaje seguro por código HTTP cuando no hay cuerpo JSON válido', () => {
      expect(parseApiError(500, null)).toEqual({
        code: 'SERVER_ERROR',
        message: 'No se pudo procesar la solicitud en este momento.',
        violations: [],
      })
    })
  })

  describe('post', () => {
    it('envía POST JSON correctamente y devuelve la respuesta parseada', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080/',
        fetchImpl: fetchMock,
      })

      const result = await client.post<{ ok: boolean }>(
        '/api/seguridad/login',
        { emailDUsuario: 'usuario@kovra.es', passwordDUsuario: 'secreto' },
        { token: 'jwt-123' },
      )

      expect(result).toEqual({ ok: true })
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8080/api/seguridad/login',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-123',
          }),
          body: JSON.stringify({
            emailDUsuario: 'usuario@kovra.es',
            passwordDUsuario: 'secreto',
          }),
        }),
      )
    })

    it('convierte respuesta HTTP 401 con ResponseError en HttpError', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({
            codigoDError: 'SEGUR00000',
            mensajeDError: 'El correo o la contraseña no son correctos',
          }),
          { status: 401 },
        ),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      await expect(client.post('/api/seguridad/login', {})).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
        code: 'SEGUR00000',
        message: 'El correo o la contraseña no son correctos',
      })
    })

    it('convierte fallos de red en HttpError con código NETWORK_ERROR', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'))

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      await expect(client.post('/api/seguridad/login', {})).rejects.toMatchObject({
        name: 'HttpError',
        status: 0,
        code: 'NETWORK_ERROR',
      })
    })

    it('aborta la petición y lanza TIMEOUT al superar el tiempo límite', async () => {
      const fetchMock = vi.fn<typeof fetch>((_input, init) => {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const abortError = new Error('The operation was aborted')
            abortError.name = 'AbortError'
            reject(abortError)
          })
        })
      })

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        timeoutMs: 20,
        fetchImpl: fetchMock,
      })

      await expect(client.post('/api/seguridad/login', {})).rejects.toMatchObject({
        name: 'HttpError',
        status: 0,
        code: 'TIMEOUT',
      })
    })

    it('reenvía credentials cuando se configura por defecto o por petición', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      )

      const client = createHttpClient({
        baseUrl: 'https://api.kauro.es',
        credentials: 'include',
        fetchImpl: fetchMock,
      })

      await client.post('/api/seguridad/refresh')
      expect(fetchMock).toHaveBeenLastCalledWith(
        'https://api.kauro.es/api/seguridad/refresh',
        expect.objectContaining({ credentials: 'include' }),
      )

      await client.post('/api/seguridad/login', {}, { credentials: 'same-origin' })
      expect(fetchMock).toHaveBeenLastCalledWith(
        'https://api.kauro.es/api/seguridad/login',
        expect.objectContaining({ credentials: 'same-origin' }),
      )
    })
  })
})
