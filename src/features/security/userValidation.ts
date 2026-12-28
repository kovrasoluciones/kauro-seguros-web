import type { CreateUserInput } from '../../types/users'

export interface UserFormErrors {
    email?: string
    firstName?: string
    lastName1?: string
    lastName2?: string
    password?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateUserForm(input: CreateUserInput): UserFormErrors {
    const errors: UserFormErrors = {}
    const trimmedEmail = input.email.trim()
    const trimmedFirstName = input.firstName.trim()
    const trimmedLastName1 = input.lastName1.trim()
    const trimmedLastName2 = input.lastName2.trim()

    if (trimmedEmail === '') {
        errors.email = 'El correo electrónico es obligatorio'
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
        errors.email = 'Introduce un correo electrónico válido'
    } else if (trimmedEmail.length > 254) {
        errors.email = 'El correo electrónico no puede superar 254 caracteres'
    }

    if (trimmedFirstName === '') {
        errors.firstName = 'El nombre es obligatorio'
    } else if (trimmedFirstName.length < 3 || trimmedFirstName.length > 50) {
        errors.firstName = 'El nombre debe contener entre 3 y 50 caracteres'
    }

    if (trimmedLastName1 === '') {
        errors.lastName1 = 'El primer apellido es obligatorio'
    } else if (trimmedLastName1.length < 3 || trimmedLastName1.length > 50) {
        errors.lastName1 = 'El primer apellido debe contener entre 3 y 50 caracteres'
    }

    if (trimmedLastName2 !== '' && (trimmedLastName2.length < 3 || trimmedLastName2.length > 50)) {
        errors.lastName2 = 'El segundo apellido debe contener entre 3 y 50 caracteres'
    }

    if (input.password === '') {
        errors.password = 'La contraseña es obligatoria'
    } else if (input.password.length < 8 || input.password.length > 72) {
        errors.password = 'La contraseña debe contener entre 8 y 72 caracteres'
    }

    return errors
}

export function hasUserFormErrors(errors: UserFormErrors): boolean {
    return Boolean(
        errors.email ||
            errors.firstName ||
            errors.lastName1 ||
            errors.lastName2 ||
            errors.password,
    )
}
