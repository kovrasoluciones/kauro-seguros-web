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

    it.each([
      'https://api.kauro.es/undefined',
      'https://api.kauro.es/null/v1',
      'http://localhost:8080/api/undefined',
    ])('rechaza URL absoluta con segmento literal undefined/null (%s)', (rawUrl) => {
      expect(() => resolveApiBaseUrl(rawUrl, rawUrl.startsWith('http://localhost'))).toThrow(
        expect.objectContaining({
          name: 'HttpError',
          code: 'CONFIG_ERROR',
        }),
      )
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

    it('usa mensaje genérico de sesión expirada para 401 autenticado sin cuerpo JSON', () => {
      expect(parseApiError(401, null, { isAuthenticatedRequest: true })).toEqual({
        code: 'HTTP_401',
        message: 'Tu sesión ha expirado o no estás autorizado. Vuelve a iniciar sesión.',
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

  describe('verbos REST adicionales', () => {
    it('envía GET sin Content-Type ni body, con Accept y Authorization', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify([{ codigoDRol: 'ROLBYADMIN' }]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      const result = await client.get<Array<{ codigoDRol: string }>>('/api/seguridad/roles', {
        token: 'jwt-get',
      })

      expect(result).toEqual([{ codigoDRol: 'ROLBYADMIN' }])
      const [, init] = fetchMock.mock.calls[0]
      expect(init?.method).toBe('GET')
      expect(init?.body).toBeUndefined()
      expect(init?.headers).toEqual({
        Accept: 'application/json',
        Authorization: 'Bearer jwt-get',
      })
    })

    it('envía PUT y PATCH con cuerpo JSON y devuelve respuesta parseada', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ updated: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      await client.put('/api/seguridad/roles/1', { descripcionDRol: 'Actualizado' }, { token: 'jwt-1' })
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        'http://localhost:8080/api/seguridad/roles/1',
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-1',
          }),
          body: JSON.stringify({ descripcionDRol: 'Actualizado' }),
        }),
      )

      await client.patch('/api/seguridad/roles/1', { activo: true }, { token: 'jwt-1' })
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        'http://localhost:8080/api/seguridad/roles/1',
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-1',
          }),
          body: JSON.stringify({ activo: true }),
        }),
      )
    })

    it('envía DELETE y devuelve undefined en respuestas 204 No Content', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status: 204 }),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      const result = await client.delete<void>('/api/seguridad/roles/1', {
        token: 'jwt-del',
        credentials: 'include',
      })

      expect(result).toBeUndefined()
      const [, init] = fetchMock.mock.calls[0]
      expect(init?.method).toBe('DELETE')
      expect(init?.body).toBeUndefined()
      expect(init?.credentials).toBe('include')
      expect(init?.headers).toEqual({
        Accept: 'application/json',
        Authorization: 'Bearer jwt-del',
      })
    })
  })

  describe('manejo centralizado de 401', () => {
    it('invoca onUnauthorized en peticiones con token que reciben 401 y relanza HttpError', async () => {
      const onUnauthorized = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({ codigoDError: 'SEGUR00004', mensajeDError: 'Token expirado.' }),
          { status: 401 },
        ),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onUnauthorized,
      })

      await expect(
        client.post('/api/seguridad/persistrol', {}, { token: 'jwt-expirado' }),
      ).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
        code: 'SEGUR00004',
      })
      expect(onUnauthorized).toHaveBeenCalledTimes(1)
    })

    it('no invoca el handler en 401 de peticiones públicas sin token Bearer', async () => {
      const onUnauthorized = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status: 401 }),
      )

      const client = createHttpClient({
        baseUrl: 'https://api.kauro.es',
        credentials: 'include',
        fetchImpl: fetchMock,
      })
      client.setUnauthorizedHandler(onUnauthorized)

      await expect(client.post('/api/seguridad/refresh')).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
      })
      expect(onUnauthorized).not.toHaveBeenCalled()
    })

    it('no invoca el handler en 401 de login sin token ni credentials include', async () => {
      const onUnauthorized = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({ codigoDError: 'SEGUR00000', mensajeDError: 'Credenciales inválidas.' }),
          { status: 401 },
        ),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onUnauthorized,
      })

      await expect(client.post('/api/seguridad/login', {})).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
      })
      expect(onUnauthorized).not.toHaveBeenCalled()
    })

    it('omite el handler cuando skipUnauthorizedHandler es true', async () => {
      const onUnauthorized = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status: 401 }),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onUnauthorized,
      })

      await expect(
        client.get('/api/seguridad/me', { token: 'jwt-1', skipUnauthorizedHandler: true }),
      ).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
      })
      expect(onUnauthorized).not.toHaveBeenCalled()
    })

    it('la función de limpieza no elimina un handler reemplazado posteriormente', async () => {
      const firstHandler = vi.fn()
      const secondHandler = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status: 401 }),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      const cleanupFirst = client.setUnauthorizedHandler(firstHandler)
      client.setUnauthorizedHandler(secondHandler)
      cleanupFirst()

      await expect(
        client.get('/api/seguridad/me', { token: 'jwt-1' }),
      ).rejects.toMatchObject({ status: 401 })

      expect(firstHandler).not.toHaveBeenCalled()
      expect(secondHandler).toHaveBeenCalledTimes(1)
    })

    it('no enmascara HttpError 401 cuando unauthorizedHandler lanza una excepción síncrona', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({ codigoDError: 'SEGUR00004', mensajeDError: 'Sesión expirada.' }),
          { status: 401 },
        ),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onUnauthorized: () => {
          throw new Error('fallo en handler')
        },
      })

      await expect(
        client.get('/api/seguridad/me', { token: 'jwt-1' }),
      ).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
        code: 'SEGUR00004',
      })
    })

    it('rechaza con mensaje genérico de sesión expirada ante 401 autenticado con cuerpo vacío', async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status: 401 }),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
      })

      await expect(
        client.get('/api/seguridad/me', { token: 'jwt-1' }),
      ).rejects.toMatchObject({
        name: 'HttpError',
        status: 401,
        code: 'HTTP_401',
        message: 'Tu sesión ha expirado o no estás autorizado. Vuelve a iniciar sesión.',
      })
    })
  })

  describe('renovación automática deduplicada ante 401', () => {
    it('deduplica llamadas concurrentes a refresh y reintenta todas las peticiones con el nuevo token', async () => {
      let resolveRefresh!: (token: string | null) => void
      const refreshPromise = new Promise<string | null>((resolve) => {
        resolveRefresh = resolve
      })
      const refreshHandler = vi.fn(() => refreshPromise)
      const unauthorizedHandler = vi.fn()

      const fetchMock = vi.fn<typeof fetch>((input, init) => {
        const headers = (init?.headers ?? {}) as Record<string, string>
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url
        if (headers.Authorization === 'Bearer old-token') {
          return Promise.resolve(new Response(null, { status: 401 }))
        }
        return Promise.resolve(
          new Response(JSON.stringify({ url, auth: headers.Authorization }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      })

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onUnauthorized: unauthorizedHandler,
      })
      client.setRefreshHandler(refreshHandler)

      const reqA = client.get<{ url: string; auth: string }>('/api/a', { token: 'old-token' })
      const reqB = client.post<{ url: string; auth: string }>('/api/b', { ok: true }, { token: 'old-token' })

      await Promise.resolve()
      resolveRefresh('new-token')

      const [resA, resB] = await Promise.all([reqA, reqB])

      expect(refreshHandler).toHaveBeenCalledTimes(1)
      expect(unauthorizedHandler).not.toHaveBeenCalled()
      expect(resA).toEqual({ url: 'http://localhost:8080/api/a', auth: 'Bearer new-token' })
      expect(resB).toEqual({ url: 'http://localhost:8080/api/b', auth: 'Bearer new-token' })
    })

    it('invoca unauthorizedHandler y no reintenta en bucle cuando el refresh falla o devuelve null', async () => {
      const refreshHandler = vi.fn(() => Promise.resolve(null))
      const unauthorizedHandler = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(
          JSON.stringify({ codigoDError: 'SEGUR00004', mensajeDError: 'Sesión expirada.' }),
          { status: 401 },
        ),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onRefreshToken: refreshHandler,
        onUnauthorized: unauthorizedHandler,
      })

      await expect(
        client.post('/api/seguridad/persistrol', {}, { token: 'expired' }),
      ).rejects.toMatchObject({ status: 401, code: 'SEGUR00004' })

      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(refreshHandler).toHaveBeenCalledTimes(1)
      expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
    })

    it('no entra en bucle si el reintento con el nuevo token sigue devolviendo 401', async () => {
      const refreshHandler = vi.fn(() => Promise.resolve('still-invalid'))
      const unauthorizedHandler = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(() =>
        Promise.resolve(new Response(null, { status: 401 })),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onRefreshToken: refreshHandler,
        onUnauthorized: unauthorizedHandler,
      })

      await expect(
        client.get('/api/seguridad/me', { token: 'old-token' }),
      ).rejects.toMatchObject({ status: 401 })

      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(refreshHandler).toHaveBeenCalledTimes(1)
      expect(unauthorizedHandler).toHaveBeenCalledTimes(1)
    })

    it('omite el refresh cuando skipAuthRefresh es true y la limpieza respeta handlers nuevos', async () => {
      const firstRefresh = vi.fn(() => Promise.resolve('t1'))
      const secondRefresh = vi.fn(() => Promise.resolve('t2'))
      const unauthorizedHandler = vi.fn()
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(() =>
        Promise.resolve(new Response(null, { status: 401 })),
      )

      const client = createHttpClient({
        baseUrl: 'http://localhost:8080',
        fetchImpl: fetchMock,
        onUnauthorized: unauthorizedHandler,
      })
      const cleanupFirst = client.setRefreshHandler(firstRefresh)
      client.setRefreshHandler(secondRefresh)
      cleanupFirst()

      await expect(
        client.get('/api/seguridad/me', { token: 'old', skipAuthRefresh: true }),
      ).rejects.toMatchObject({ status: 401 })
      expect(firstRefresh).not.toHaveBeenCalled()
      expect(secondRefresh).not.toHaveBeenCalled()
      expect(unauthorizedHandler).toHaveBeenCalledTimes(1)

      await expect(
        client.get('/api/seguridad/me', { token: 'old' }),
      ).rejects.toMatchObject({ status: 401 })
      expect(firstRefresh).not.toHaveBeenCalled()
      expect(secondRefresh).toHaveBeenCalledTimes(1)
    })
  })
})
