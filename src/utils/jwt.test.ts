import { describe, expect, it } from 'vitest'
import { canAccessSecurityModule, extractJwtGroups, hasAnyRole } from './jwt'

function encodeBase64Url(value: string): string {
    const bytes = new TextEncoder().encode(value)
    let binary = ''
    for (const byte of bytes) {
        binary += String.fromCharCode(byte)
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function createFakeJwt(payload: unknown): string {
    const header = encodeBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
    const body = encodeBase64Url(JSON.stringify(payload))
    return `${header}.${body}.signature`
}

describe('jwt utils', () => {
    it('extrae múltiples roles normalizados y sin duplicados del claim groups', () => {
        const token = createFakeJwt({
            sub: 'admin@kovra.es',
            groups: [' rolconsult ', 'ROLGESSEGU', 'rolconsult', '', '   ', 123, null],
        })

        expect(extractJwtGroups(token)).toEqual(['ROLCONSULT', 'ROLGESSEGU'])
    })

    it('soporta payloads UTF-8 con caracteres acentuados', () => {
        const token = createFakeJwt({
            sub: 'ñandú@kovra.es',
            name: 'Sofía Pérez',
            groups: ['ROLBYADMIN'],
        })

        expect(extractJwtGroups(token)).toEqual(['ROLBYADMIN'])
    })

    it('devuelve array vacío si el token no contiene el claim groups o no es array', () => {
        expect(extractJwtGroups(createFakeJwt({ sub: 'user@kovra.es' }))).toEqual([])
        expect(extractJwtGroups(createFakeJwt({ groups: 'ROLBYADMIN' }))).toEqual([])
        expect(extractJwtGroups(createFakeJwt({ groups: null }))).toEqual([])
    })

    it('devuelve array vacío sin lanzar excepciones ante tokens malformados o vacíos', () => {
        expect(extractJwtGroups(undefined)).toEqual([])
        expect(extractJwtGroups(null)).toEqual([])
        expect(extractJwtGroups('')).toEqual([])
        expect(extractJwtGroups('   ')).toEqual([])
        expect(extractJwtGroups('jwt.header.payload')).toEqual([])
        expect(extractJwtGroups('solo-un-segmento')).toEqual([])
        expect(extractJwtGroups('a..c')).toEqual([])
        expect(extractJwtGroups('a.!!!.c')).toEqual([])
        expect(extractJwtGroups('a.eA.c')).toEqual([])
    })

    it('evalúa hasAnyRole correctamente', () => {
        const token = createFakeJwt({ groups: ['ROLCONSULT'] })

        expect(hasAnyRole(token, ['rolconsult', 'ROLBYADMIN'])).toBe(true)
        expect(hasAnyRole(token, ['ROLBYADMIN'])).toBe(false)
        expect(hasAnyRole(token, [])).toBe(false)
        expect(hasAnyRole('invalid', ['ROLCONSULT'])).toBe(false)
    })

    it('autoriza canAccessSecurityModule solo con ROLBYADMIN o ROLGESSEGU', () => {
        expect(canAccessSecurityModule(createFakeJwt({ groups: ['ROLBYADMIN'] }))).toBe(true)
        expect(canAccessSecurityModule(createFakeJwt({ groups: ['ROLGESSEGU'] }))).toBe(true)
        expect(canAccessSecurityModule(createFakeJwt({ groups: ['rolconsult', 'rolgessegu'] }))).toBe(true)
        expect(canAccessSecurityModule(createFakeJwt({ groups: ['ROLCONSULT'] }))).toBe(false)
        expect(canAccessSecurityModule(createFakeJwt({}))).toBe(false)
        expect(canAccessSecurityModule('jwt.header.payload')).toBe(false)
    })
})
