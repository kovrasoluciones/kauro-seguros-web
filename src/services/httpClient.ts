export interface ApiResponseError {
    codigoDError?: string
    mensajeDError?: string
}

export interface ApiViolation {
    field?: string
    message?: string
}

export interface ApiConstraintViolationError {
    title?: string
    status?: number
    violations?: ApiViolation[]
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type RefreshTokenHandler = () => Promise<string | null>

export interface HttpRequestOptions {
    token?: string | null
    headers?: Record<string, string>
    timeoutMs?: number
    credentials?: RequestCredentials
    skipAuthRefresh?: boolean
    skipUnauthorizedHandler?: boolean
}

export interface HttpClient {
    get<TResponse>(path: string, options?: HttpRequestOptions): Promise<TResponse>
    post<TResponse>(
        path: string,
        body?: unknown,
        options?: HttpRequestOptions,
    ): Promise<TResponse>
    put<TResponse>(
        path: string,
        body?: unknown,
        options?: HttpRequestOptions,
    ): Promise<TResponse>
    patch<TResponse>(
        path: string,
        body?: unknown,
        options?: HttpRequestOptions,
    ): Promise<TResponse>
    delete<TResponse>(path: string, options?: HttpRequestOptions): Promise<TResponse>
    setUnauthorizedHandler(handler: (() => void) | null): () => void
    setRefreshHandler(handler: RefreshTokenHandler | null): () => void
}

export interface HttpClientConfig {
    baseUrl?: string
    timeoutMs?: number
    fetchImpl?: typeof fetch
    isDev?: boolean
    credentials?: RequestCredentials
    onUnauthorized?: () => void
    onRefreshToken?: RefreshTokenHandler
}

const DEFAULT_DEV_API_BASE_URL = 'http://localhost:8080'
const DEFAULT_TIMEOUT_MS = 10_000
const INVALID_LITERAL_PATH_SEGMENT = /(^|\/)(undefined|null)(\/|$)/

export class HttpError extends Error {
    readonly status: number
    readonly code: string
    readonly violations: ApiViolation[]

    constructor(
        status: number,
        code: string,
        message: string,
        violations: ApiViolation[] = [],
    ) {
        super(message)
        this.name = 'HttpError'
        this.status = status
        this.code = code
        this.violations = violations
    }
}

export function resolveApiBaseUrl(rawBaseUrl?: string, isDev = false): string {
    const trimmed = rawBaseUrl?.trim() ?? ''

    if (trimmed === 'undefined' || trimmed === 'null') {
        throw new HttpError(
            0,
            'CONFIG_ERROR',
            'La URL base de la API (VITE_API_BASE_URL) no está configurada.',
        )
    }

    if (trimmed === '') {
        if (isDev) {
            return DEFAULT_DEV_API_BASE_URL
        }
        throw new HttpError(
            0,
            'CONFIG_ERROR',
            'La URL base de la API (VITE_API_BASE_URL) no está configurada.',
        )
    }

    const isHttpUrl = trimmed.startsWith('http://') || trimmed.startsWith('https://')
    const isRelativePath = trimmed.startsWith('/')

    if (!isHttpUrl && !isRelativePath) {
        throw new HttpError(
            0,
            'CONFIG_ERROR',
            'La URL base de la API (VITE_API_BASE_URL) tiene un formato inválido.',
        )
    }

    if (/\s/.test(trimmed)) {
        throw new HttpError(
            0,
            'CONFIG_ERROR',
            'La URL base de la API (VITE_API_BASE_URL) tiene un formato inválido.',
        )
    }

    if (isHttpUrl) {
        try {
            const parsed = new URL(trimmed)
            if (parsed.hostname === '' || INVALID_LITERAL_PATH_SEGMENT.test(parsed.pathname)) {
                throw new Error('invalid url')
            }
        } catch {
            throw new HttpError(
                0,
                'CONFIG_ERROR',
                'La URL base de la API (VITE_API_BASE_URL) tiene un formato inválido.',
            )
        }
    } else if (INVALID_LITERAL_PATH_SEGMENT.test(trimmed)) {
        throw new HttpError(
            0,
            'CONFIG_ERROR',
            'La URL base de la API (VITE_API_BASE_URL) tiene un formato inválido.',
        )
    }

    return trimmed.replace(/\/+$/, '')
}

function getFallbackMessageForStatus(status: number, isAuthenticatedRequest = false): string {
    if (status === 400) {
        return 'Los datos enviados no son válidos.'
    }
    if (status === 401) {
        return isAuthenticatedRequest
            ? 'Tu sesión ha expirado o no estás autorizado. Vuelve a iniciar sesión.'
            : 'El correo o la contraseña no son correctos.'
    }
    if (status >= 500) {
        return 'No se pudo procesar la solicitud en este momento.'
    }
    return 'Se ha producido un error inesperado al comunicarse con el servidor.'
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
}

function extractViolations(body: unknown): ApiViolation[] {
    if (!isRecord(body) || !Array.isArray(body.violations)) {
        return []
    }

    return body.violations
        .filter(isRecord)
        .map((entry) => ({
            field: typeof entry.field === 'string' ? entry.field : undefined,
            message: typeof entry.message === 'string' ? entry.message : undefined,
        }))
        .filter((entry) => Boolean(entry.message && entry.message.trim() !== ''))
}

export function parseApiError(
    status: number,
    body: unknown,
    options?: { isAuthenticatedRequest?: boolean },
): { code: string; message: string; violations: ApiViolation[] } {
    if (isRecord(body)) {
        const rawCode = typeof body.codigoDError === 'string' ? body.codigoDError : undefined
        const rawMessage =
            typeof body.mensajeDError === 'string' && body.mensajeDError.trim() !== ''
                ? body.mensajeDError.trim()
                : undefined

        if (rawMessage) {
            return {
                code: rawCode ?? `HTTP_${status}`,
                message: rawMessage,
                violations: [],
            }
        }

        const violations = extractViolations(body)
        if (violations.length > 0) {
            const uniqueMessages = Array.from(
                new Set(violations.map((item) => item.message!.trim())),
            )
            return {
                code: 'CONSTRAINT_VIOLATION',
                message: uniqueMessages.join(' '),
                violations,
            }
        }
    }

    return {
        code: status >= 500 ? 'SERVER_ERROR' : `HTTP_${status}`,
        message: getFallbackMessageForStatus(status, options?.isAuthenticatedRequest),
        violations: [],
    }
}

function buildUrl(baseUrl: string, path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    return `${baseUrl}${normalizedPath}`
}

function parseJsonSafely(text: string): unknown {
    if (text.trim() === '') {
        return null
    }
    try {
        return JSON.parse(text) as unknown
    } catch {
        return null
    }
}

export function createHttpClient(config?: HttpClientConfig): HttpClient {
    const fetchFn = config?.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args))
    const defaultTimeoutMs = config?.timeoutMs ?? DEFAULT_TIMEOUT_MS
    const isDev = config?.isDev ?? import.meta.env.DEV
    const rawBaseUrl = config?.baseUrl ?? import.meta.env.VITE_API_BASE_URL
    const defaultCredentials: RequestCredentials = config?.credentials ?? 'include'
    let unauthorizedHandler: (() => void) | null = config?.onUnauthorized ?? null
    let refreshHandler: RefreshTokenHandler | null = config?.onRefreshToken ?? null
    let inFlightRefreshPromise: Promise<string | null> | null = null

    function notifyUnauthorized(): void {
        try {
            unauthorizedHandler?.()
        } catch {
            // Evitar que un fallo síncrono en el handler enmascare el HttpError(401)
        }
    }

    function runDeduplicatedRefresh(): Promise<string | null> {
        if (inFlightRefreshPromise !== null) {
            return inFlightRefreshPromise
        }

        const activeHandler = refreshHandler
        if (activeHandler === null) {
            return Promise.resolve(null)
        }

        inFlightRefreshPromise = (async () => {
            try {
                const token = await activeHandler()
                return typeof token === 'string' && token.trim() !== '' ? token : null
            } catch {
                return null
            }
        })().finally(() => {
            inFlightRefreshPromise = null
        })

        return inFlightRefreshPromise
    }

    async function request<TResponse>(
        method: HttpMethod,
        path: string,
        body?: unknown,
        options?: HttpRequestOptions,
    ): Promise<TResponse> {
        const baseUrl = resolveApiBaseUrl(rawBaseUrl, isDev)
        const url = buildUrl(baseUrl, path)
        const timeoutMs = options?.timeoutMs ?? defaultTimeoutMs
        const controller = new AbortController()
        const timeoutId = globalThis.setTimeout(() => {
            controller.abort()
        }, timeoutMs)

        const shouldSendJsonContentType =
            body !== undefined || method === 'POST' || method === 'PUT' || method === 'PATCH'
        const headers: Record<string, string> = {
            Accept: 'application/json',
            ...(shouldSendJsonContentType ? { 'Content-Type': 'application/json' } : {}),
            ...options?.headers,
        }

        const hasBearerToken = Boolean(options?.token)
        if (options?.token) {
            headers.Authorization = `Bearer ${options.token}`
        }

        const credentials = options?.credentials ?? defaultCredentials

        try {
            const response = await fetchFn(url, {
                method,
                headers,
                signal: controller.signal,
                credentials,
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            })

            if (!response.ok) {
                const rawText = await response.text()
                const parsedBody = parseJsonSafely(rawText)
                const parsedError = parseApiError(response.status, parsedBody, {
                    isAuthenticatedRequest: hasBearerToken,
                })

                if (response.status === 401 && hasBearerToken) {
                    if (!options?.skipAuthRefresh && refreshHandler !== null) {
                        globalThis.clearTimeout(timeoutId)
                        const newToken = await runDeduplicatedRefresh()
                        if (newToken !== null) {
                            return await request<TResponse>(method, path, body, {
                                ...options,
                                token: newToken,
                                skipAuthRefresh: true,
                            })
                        }
                    }

                    if (!options?.skipUnauthorizedHandler) {
                        notifyUnauthorized()
                    }
                }

                throw new HttpError(
                    response.status,
                    parsedError.code,
                    parsedError.message,
                    parsedError.violations,
                )
            }

            if (response.status === 204) {
                return undefined as TResponse
            }

            const rawText = await response.text()
            return parseJsonSafely(rawText) as TResponse
        } catch (error) {
            if (error instanceof HttpError) {
                throw error
            }

            if (error instanceof Error && error.name === 'AbortError') {
                throw new HttpError(
                    0,
                    'TIMEOUT',
                    'La solicitud ha tardado demasiado tiempo. Inténtalo de nuevo.',
                )
            }

            throw new HttpError(
                0,
                'NETWORK_ERROR',
                'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.',
            )
        } finally {
            globalThis.clearTimeout(timeoutId)
        }
    }

    return {
        get<TResponse>(path: string, options?: HttpRequestOptions): Promise<TResponse> {
            return request<TResponse>('GET', path, undefined, options)
        },
        post<TResponse>(
            path: string,
            body?: unknown,
            options?: HttpRequestOptions,
        ): Promise<TResponse> {
            return request<TResponse>('POST', path, body, options)
        },
        put<TResponse>(
            path: string,
            body?: unknown,
            options?: HttpRequestOptions,
        ): Promise<TResponse> {
            return request<TResponse>('PUT', path, body, options)
        },
        patch<TResponse>(
            path: string,
            body?: unknown,
            options?: HttpRequestOptions,
        ): Promise<TResponse> {
            return request<TResponse>('PATCH', path, body, options)
        },
        delete<TResponse>(path: string, options?: HttpRequestOptions): Promise<TResponse> {
            return request<TResponse>('DELETE', path, undefined, options)
        },
        setUnauthorizedHandler(handler: (() => void) | null): () => void {
            unauthorizedHandler = handler
            return () => {
                if (unauthorizedHandler === handler) {
                    unauthorizedHandler = null
                }
            }
        },
        setRefreshHandler(handler: RefreshTokenHandler | null): () => void {
            refreshHandler = handler
            return () => {
                if (refreshHandler === handler) {
                    refreshHandler = null
                }
            }
        },
    }
}

export const httpClient: HttpClient = createHttpClient()
