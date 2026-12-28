import { describe, expect, it } from 'vitest'
import { hasRoleFormErrors, validateRoleForm } from './roleValidation'

describe('roleValidation', () => {
    it('acepta un código de 10 caracteres sin espacios y una descripción válida', () => {
        const errors = validateRoleForm('ROLNUEVO00', 'Rol de gestión de pólizas')

        expect(errors).toEqual({})
        expect(hasRoleFormErrors(errors)).toBe(false)
    })

    it('rechaza código vacío, corto, largo o con espacios internos', () => {
        expect(validateRoleForm('', 'Descripción válida').code).toBe('El código de rol es obligatorio')
        expect(validateRoleForm('   ', 'Descripción válida').code).toBe('El código de rol es obligatorio')
        expect(validateRoleForm('CORTO', 'Descripción válida').code).toBe(
            'El código de rol debe contener exactamente 10 caracteres',
        )
        expect(validateRoleForm('ROLNUEVO001', 'Descripción válida').code).toBe(
            'El código de rol debe contener exactamente 10 caracteres',
        )
        expect(validateRoleForm('ROL NUEV00', 'Descripción válida').code).toBe(
            'El código de rol no puede contener espacios',
        )
    })

    it('rechaza descripción vacía, menor de 3 o mayor de 255 caracteres', () => {
        expect(validateRoleForm('ROLNUEVO00', '').description).toBe(
            'La descripción del rol es obligatoria',
        )
        expect(validateRoleForm('ROLNUEVO00', 'AB').description).toBe(
            'La descripción del rol debe contener entre 3 y 255 caracteres',
        )
        expect(validateRoleForm('ROLNUEVO00', 'A'.repeat(256)).description).toBe(
            'La descripción del rol debe contener entre 3 y 255 caracteres',
        )
        expect(validateRoleForm('ROLNUEVO00', 'A'.repeat(255)).description).toBeUndefined()
    })
})
