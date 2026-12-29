export interface RoleFormErrors {
    code?: string
    description?: string
}

export function validateRoleForm(code: string, description: string): RoleFormErrors {
    const errors: RoleFormErrors = {}
    const trimmedCode = code.trim()
    const trimmedDescription = description.trim()

    if (trimmedCode === '') {
        errors.code = 'El código de rol es obligatorio'
    } else if (/\s/.test(trimmedCode)) {
        errors.code = 'El código de rol no puede contener espacios'
    } else if (trimmedCode.length !== 10) {
        errors.code = 'El código de rol debe contener exactamente 10 caracteres'
    }

    if (trimmedDescription === '') {
        errors.description = 'La descripción del rol es obligatoria'
    } else if (trimmedDescription.length < 3 || trimmedDescription.length > 255) {
        errors.description = 'La descripción del rol debe contener entre 3 y 255 caracteres'
    }

    return errors
}

export function hasRoleFormErrors(errors: RoleFormErrors): boolean {
    return Boolean(errors.code || errors.description)
}
