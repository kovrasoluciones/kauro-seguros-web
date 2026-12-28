export interface CreateUserInput {
    email: string
    firstName: string
    lastName1: string
    lastName2: string
    password: string
}

export interface CreateUserRequestDto {
    emailDUsuario: string
    passwordDUsuario: string
    nombreDUsuario: string
    apellido1DUsuario: string
    apellido2DUsuario: string | null
}

export interface CreateUserResponseDto {
    emailDUsuario: string
    nombreDUsuario: string
    apellido1DUsuario: string
    apellido2DUsuario: string | null
}

export type UserErrorCode =
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'CONFLICT'
    | 'VALIDATION_ERROR'
    | 'NETWORK_ERROR'
    | 'TIMEOUT'
    | 'SERVER_ERROR'
    | 'CONFIG_ERROR'

export class UserError extends Error {
    readonly code: UserErrorCode
    readonly backendCode?: string
    readonly status?: number

    constructor(
        code: UserErrorCode,
        message: string,
        options?: { backendCode?: string; status?: number },
    ) {
        super(message)
        this.name = 'UserError'
        this.code = code
        this.backendCode = options?.backendCode
        this.status = options?.status
    }
}

export interface UsersService {
    createUser(input: CreateUserInput, token: string): Promise<CreateUserResponseDto>
}
