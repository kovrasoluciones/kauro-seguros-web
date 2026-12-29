import type { ApiViolation } from '../services/httpClient'

export interface CreateRoleInput {
    code: string
    description: string
}

export interface CreateRoleRequestDto {
    codigoDRol: string
    descripcionDRol: string
}

export interface CreateRoleResponseDto {
    codigoDRol: string
    descripcionDRol: string
}

export type RoleErrorCode =
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'CONFLICT'
    | 'VALIDATION_ERROR'
    | 'NETWORK_ERROR'
    | 'TIMEOUT'
    | 'SERVER_ERROR'
    | 'CONFIG_ERROR'

export class RoleError extends Error {
    readonly code: RoleErrorCode
    readonly backendCode?: string
    readonly status?: number
    readonly violations: ApiViolation[]

    constructor(
        code: RoleErrorCode,
        message: string,
        options?: { backendCode?: string; status?: number; violations?: ApiViolation[] },
    ) {
        super(message)
        this.name = 'RoleError'
        this.code = code
        this.backendCode = options?.backendCode
        this.status = options?.status
        this.violations = options?.violations ?? []
    }
}

export interface RolesService {
    createRole(input: CreateRoleInput, token: string): Promise<CreateRoleResponseDto>
}
