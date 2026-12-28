import { describe, expect, it } from 'vitest'
import { hasUserFormErrors, validateUserForm } from './userValidation'

const VALID_INPUT = {
    email: 'ana@kovra.es',
    firstName: 'Ana',
    lastName1: 'López',
    lastName2: '',
    password: 'ClaveSegura1!',
}

describe('userValidation', () => {
    it('acepta datos válidos con y sin segundo apellido', () => {
        expect(validateUserForm(VALID_INPUT)).toEqual({})
        expect(hasUserFormErrors(validateUserForm(VALID_INPUT))).toBe(false)
        expect(validateUserForm({ ...VALID_INPUT, lastName2: 'García' })).toEqual({})
    })

    it('valida correo obligatorio, formato y longitud máxima de 254 caracteres', () => {
        expect(validateUserForm({ ...VALID_INPUT, email: '' }).email).toBe(
            'El correo electrónico es obligatorio',
        )
        expect(validateUserForm({ ...VALID_INPUT, email: 'correo-invalido' }).email).toBe(
            'Introduce un correo electrónico válido',
        )
        expect(
            validateUserForm({ ...VALID_INPUT, email: `${'a'.repeat(246)}@kovra.es` }).email,
        ).toBe('El correo electrónico no puede superar 254 caracteres')
        expect(
            validateUserForm({ ...VALID_INPUT, email: `${'a'.repeat(245)}@kovra.es` }).email,
        ).toBeUndefined()
    })

    it('valida nombre, primer apellido y segundo apellido opcional (3 a 50 caracteres)', () => {
        expect(validateUserForm({ ...VALID_INPUT, firstName: '' }).firstName).toBe(
            'El nombre es obligatorio',
        )
        expect(validateUserForm({ ...VALID_INPUT, firstName: 'An' }).firstName).toBe(
            'El nombre debe contener entre 3 y 50 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, firstName: 'A'.repeat(51) }).firstName).toBe(
            'El nombre debe contener entre 3 y 50 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, lastName1: '' }).lastName1).toBe(
            'El primer apellido es obligatorio',
        )
        expect(validateUserForm({ ...VALID_INPUT, lastName1: 'Lo' }).lastName1).toBe(
            'El primer apellido debe contener entre 3 y 50 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, lastName1: 'L'.repeat(51) }).lastName1).toBe(
            'El primer apellido debe contener entre 3 y 50 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, lastName2: '   ' }).lastName2).toBeUndefined()
        expect(validateUserForm({ ...VALID_INPUT, lastName2: 'Ga' }).lastName2).toBe(
            'El segundo apellido debe contener entre 3 y 50 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, lastName2: 'G'.repeat(51) }).lastName2).toBe(
            'El segundo apellido debe contener entre 3 y 50 caracteres',
        )
    })

    it('valida contraseña obligatoria y longitud de 8 a 72 caracteres', () => {
        expect(validateUserForm({ ...VALID_INPUT, password: '' }).password).toBe(
            'La contraseña es obligatoria',
        )
        expect(validateUserForm({ ...VALID_INPUT, password: '1234567' }).password).toBe(
            'La contraseña debe contener entre 8 y 72 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, password: '1'.repeat(73) }).password).toBe(
            'La contraseña debe contener entre 8 y 72 caracteres',
        )
        expect(validateUserForm({ ...VALID_INPUT, password: '1'.repeat(72) }).password).toBeUndefined()
    })
})
