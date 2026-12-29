export interface LoginFormErrors {
    email?: string
    password?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email: string): string | undefined {
    const trimmedEmail = email.trim()
    if (trimmedEmail === '') {
        return 'El correo electrónico es obligatorio'
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
        return 'Introduce un correo electrónico válido'
    }
    return undefined
}

export function validateLoginForm(email: string, password: string): LoginFormErrors {
    const errors: LoginFormErrors = {}
    const emailError = validateEmail(email)
    if (emailError) {
        errors.email = emailError
    }
    if (password === '') {
        errors.password = 'La contraseña es obligatoria'
    }
    return errors
}

export function hasLoginFormErrors(errors: LoginFormErrors): boolean {
    return Boolean(errors.email || errors.password)
}
