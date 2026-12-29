import { vi } from 'vitest'
import type { HttpClient, HttpRequestOptions } from '../services/httpClient'

type BodyRequestFn = (
    path: string,
    body?: unknown,
    options?: HttpRequestOptions,
) => Promise<unknown>
type RequestFn = (path: string, options?: HttpRequestOptions) => Promise<unknown>
type UnauthorizedHandlerFn = (handler: (() => void) | null) => () => void
type RefreshHandlerFn = (handler: (() => Promise<string | null>) | null) => () => void

export function createMockHttpClient(postImpl: BodyRequestFn) {
    const postMock = vi.fn<BodyRequestFn>(postImpl)
    const unusedGetMock = vi.fn<RequestFn>(() => Promise.reject(new Error('Not implemented')))
    const unusedBodyMock = vi.fn<BodyRequestFn>(() => Promise.reject(new Error('Not implemented')))
    const setUnauthorizedHandlerMock = vi.fn<UnauthorizedHandlerFn>(() => () => {})
    const setRefreshHandlerMock = vi.fn<RefreshHandlerFn>(() => () => {})

    const client: HttpClient = {
        get: unusedGetMock as HttpClient['get'],
        post: postMock as HttpClient['post'],
        put: unusedBodyMock as HttpClient['put'],
        patch: unusedBodyMock as HttpClient['patch'],
        delete: unusedGetMock as HttpClient['delete'],
        setUnauthorizedHandler: setUnauthorizedHandlerMock,
        setRefreshHandler: setRefreshHandlerMock,
    }

    return { client, postMock }
}
