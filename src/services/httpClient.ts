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

export interface HttpRequestOptions {
    token?: string | null
    headers?: Record<string, string>
    timeoutMs?: number
    credentials?: RequestCredentials
}

export interface HttpClient {
    post<TResponse>(
        path: string,
        body?: unknown,
        options?: HttpRequestOptions,
    ): Promise<TResponse>
}

export interface HttpClientConfig {
    baseUrl?: string
    timeoutMs?: number
    fetchImpl?: typeof fetch
    isDev?: boolean
    credentials?: RequestCredentials
}

const DEFAULT_DEV_API_BASE_URL = 'http://localhost:8080'
const DEFAULT_TIMEOUT_MS = 10_000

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
            if (parsed.hostname === '') {
                throw new Error('empty hostname')
            }
        } catch {
            throw new HttpError(
                0,
                'CONFIG_ERROR',
                'La URL base de la API (VITE_API_BASE_URL) tiene un formato inválido.',
            )
        }
    } else if (/(^|\/)(undefined|null)(\/|$)/.test(trimmed)) {
        throw new HttpError(
            0,
            'CONFIG_ERROR',
            'La URL base de la API (VITE_API_BASE_URL) tiene un formato inválido.',
        )
    }

    return trimmed.replace(/\/+$/, '')
}

function getFallbackMessageForStatus(status: number): string {
    if (status === 400) {
        return 'Los datos enviados no son válidos.'
    }
    if (status === 401) {
        return 'El correo o la contraseña no son correctos.'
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
        message: getFallbackMessageForStatus(status),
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

    return {
        async post<TResponse>(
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

            const headers: Record<string, string> = {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...options?.headers,
            }

            if (options?.token) {
                headers.Authorization = `Bearer ${options.token}`
            }

            const credentials = options?.credentials ?? config?.credentials

            try {
                const response = await fetchFn(url, {
                    method: 'POST',
                    headers,
                    body: body === undefined ? undefined : JSON.stringify(body),
                    signal: controller.signal,
                    ...(credentials ? { credentials } : {}),
                })

                const rawText = await response.text()
                const parsedBody = parseJsonSafely(rawText)

                if (!response.ok) {
                    const parsedError = parseApiError(response.status, parsedBody)
                    throw new HttpError(
                        response.status,
                        parsedError.code,
                        parsedError.message,
                        parsedError.violations,
                    )
                }

                return parsedBody as TResponse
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
        },
    }
}

export const httpClient: HttpClient = createHttpClient()
