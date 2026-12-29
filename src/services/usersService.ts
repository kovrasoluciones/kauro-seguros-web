import { UserError } from '../types/users'
import type {
    CreateUserInput,
    CreateUserRequestDto,
    CreateUserResponseDto,
    UsersService,
} from '../types/users'
import { HttpError, httpClient } from './httpClient'
import type { HttpClient } from './httpClient'

const PERSIST_USER_ENDPOINT = '/api/seguridad/persistusuario'

function isValidCreateUserResponse(value: unknown): value is CreateUserResponseDto {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const candidate = value as Partial<CreateUserResponseDto>
    const isApellido2Valid =
        candidate.apellido2DUsuario === null ||
        candidate.apellido2DUsuario === undefined ||
        typeof candidate.apellido2DUsuario === 'string'
    return (
        typeof candidate.emailDUsuario === 'string' &&
        candidate.emailDUsuario.trim() !== '' &&
        typeof candidate.nombreDUsuario === 'string' &&
        candidate.nombreDUsuario.trim() !== '' &&
        typeof candidate.apellido1DUsuario === 'string' &&
        candidate.apellido1DUsuario.trim() !== '' &&
        isApellido2Valid
    )
}

function mapHttpErrorToUserError(error: HttpError): UserError {
    if (error.status === 401) {
        return new UserError(
            'UNAUTHORIZED',
            'Tu sesión ha expirado o el token ya no es válido. Vuelve a iniciar sesión.',
            {
                backendCode: error.code,
                status: error.status,
            },
        )
    }
    if (error.status === 403) {
        return new UserError(
            'FORBIDDEN',
            'No tienes permisos para crear usuarios.',
            {
                backendCode: error.code,
                status: error.status,
            },
        )
    }
    if (error.status === 409) {
        return new UserError(
            'CONFLICT',
            error.message || 'Ya existe un usuario registrado con ese correo electrónico.',
            {
                backendCode: error.code,
                status: error.status,
            },
        )
    }
    if (error.status === 400) {
        return new UserError('VALIDATION_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
            violations: error.violations,
        })
    }
    if (error.code === 'TIMEOUT') {
        return new UserError('TIMEOUT', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.code === 'CONFIG_ERROR') {
        return new UserError('CONFIG_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    if (error.code === 'NETWORK_ERROR') {
        return new UserError('NETWORK_ERROR', error.message, {
            backendCode: error.code,
            status: error.status,
        })
    }
    return new UserError('SERVER_ERROR', error.message, {
        backendCode: error.code,
        status: error.status,
    })
}

export function createUsersService(client: HttpClient = httpClient): UsersService {
    return {
        async createUser(input: CreateUserInput, token: string): Promise<CreateUserResponseDto> {
            const trimmedLastName2 = input.lastName2.trim()
            const payload: CreateUserRequestDto = {
                emailDUsuario: input.email.trim().toLowerCase(),
                passwordDUsuario: input.password,
                nombreDUsuario: input.firstName.trim(),
                apellido1DUsuario: input.lastName1.trim(),
                apellido2DUsuario: trimmedLastName2 === '' ? null : trimmedLastName2,
            }

            try {
                const response = await client.post<CreateUserResponseDto>(
                    PERSIST_USER_ENDPOINT,
                    payload,
                    { token },
                )
                if (!isValidCreateUserResponse(response)) {
                    throw new UserError(
                        'SERVER_ERROR',
                        'La respuesta recibida del servidor al crear el usuario no es válida.',
                    )
                }
                return {
                    emailDUsuario: response.emailDUsuario,
                    nombreDUsuario: response.nombreDUsuario,
                    apellido1DUsuario: response.apellido1DUsuario,
                    apellido2DUsuario: response.apellido2DUsuario ?? null,
                }
            } catch (error) {
                if (error instanceof UserError) {
                    throw error
                }
                if (error instanceof HttpError) {
                    throw mapHttpErrorToUserError(error)
                }
                throw new UserError(
                    'SERVER_ERROR',
                    'No se pudo crear el usuario en este momento. Inténtalo de nuevo.',
                )
            }
        },
    }
}

export const usersService: UsersService = createUsersService()
