import { describe, expect, it } from 'vitest'
import { mapApiViolations } from './violationMapper'

describe('violationMapper', () => {
    it('mapea rutas cualificadas de Hibernate Validator y nombres directos de campo', () => {
        const result = mapApiViolations(
            [
                {
                    field: 'login.requestLogin.emailDUsuario',
                    message: 'El formato del email no es válido.',
                },
                {
                    field: 'passwordDUsuario',
                    message: 'La contraseña es obligatoria.',
                },
            ],
            {
                emailDUsuario: 'email',
                passwordDUsuario: 'password',
            },
        )

        expect(result).toEqual({
            fieldErrors: {
                email: 'El formato del email no es válido.',
                password: 'La contraseña es obligatoria.',
            },
            unmappedMessages: [],
        })
    })

    it('concatena múltiples mensajes únicos sobre el mismo campo', () => {
        const result = mapApiViolations(
            [
                {
                    field: 'persistRol.requestRol.codigoDRol',
                    message: 'El código de rol debe contener 10 caracteres.',
                },
                {
                    field: 'persistRol.requestRol.codigoDRol',
                    message: 'El código de rol debe contener 10 caracteres.',
                },
                {
                    field: 'codigoDRol',
                    message: 'El código no puede contener espacios.',
                },
            ],
            {
                codigoDRol: 'code',
                descripcionDRol: 'description',
            },
        )

        expect(result).toEqual({
            fieldErrors: {
                code: 'El código de rol debe contener 10 caracteres. El código no puede contener espacios.',
            },
            unmappedMessages: [],
        })
    })

    it('agrupa en unmappedMessages campos sin correspondencia, vacíos o ausentes e ignora mensajes vacíos', () => {
        const result = mapApiViolations(
            [
                { field: 'persistUsuario.requestUsuario.otroCampo', message: 'Error general 1.' },
                { field: '   ', message: 'Error sin campo.' },
                { message: 'Error sin propiedad field.' },
                { field: 'persistUsuario.requestUsuario.otroCampo', message: 'Error general 1.' },
                { field: 'persistUsuario.requestUsuario.emailDUsuario', message: '   ' },
                { field: 'persistUsuario.requestUsuario.emailDUsuario', message: '' },
            ],
            {
                emailDUsuario: 'email',
            },
        )

        expect(result).toEqual({
            fieldErrors: {},
            unmappedMessages: [
                'Error general 1.',
                'Error sin campo.',
                'Error sin propiedad field.',
            ],
        })
    })

    it('trata nombres heredados de Object.prototype como no mapeados', () => {
        const result = mapApiViolations(
            [
                { field: 'req.toString', message: 'Violación toString.' },
                { field: 'req.constructor', message: 'Violación constructor.' },
            ],
            {
                emailDUsuario: 'email',
            },
        )

        expect(result).toEqual({
            fieldErrors: {},
            unmappedMessages: ['Violación toString.', 'Violación constructor.'],
        })
    })
})
