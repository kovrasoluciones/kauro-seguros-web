export interface LoginFormErrors {
    email?: string
    password?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLoginForm(email: string, password: string): LoginFormErrors {
    const errors: LoginFormErrors = {}
    const trimmedEmail = email.trim()
    if (trimmedEmail === '') {
        errors.email = 'El correo electrónico es obligatorio'
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
        errors.email = 'Introduce un correo electrónico válido'
    }
    if (password === '') {
        errors.password = 'La contraseña es obligatoria'
    }
    return errors
}

export function hasLoginFormErrors(errors: LoginFormErrors): boolean {
    return Boolean(errors.email || errors.password)
}
