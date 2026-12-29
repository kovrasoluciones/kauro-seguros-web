import { RoleError } from '../types/roles'
import type {
    CreateRoleInput,
    CreateRoleRequestDto,
    CreateRoleResponseDto,
    RolesService,
} from '../types/roles'
import { HttpError, httpClient } from './httpClient'
import type { HttpClient } from './httpClient'
import { mapDomainHttpError } from './serviceErrorMapper'

const PERSIST_ROLE_ENDPOINT = '/api/seguridad/persistrol'

function isValidCreateRoleResponse(value: unknown): value is CreateRoleResponseDto {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const candidate = value as Partial<CreateRoleResponseDto>
    return (
        typeof candidate.codigoDRol === 'string' &&
        candidate.codigoDRol.trim() !== '' &&
        typeof candidate.descripcionDRol === 'string' &&
        candidate.descripcionDRol.trim() !== ''
    )
}

function mapHttpErrorToRoleError(error: HttpError): RoleError {
    return mapDomainHttpError(
        error,
        (code, message, options) => new RoleError(code, message, options),
        {
            forbidden: 'No tienes permisos para crear roles.',
            conflictFallback: 'Ya existe un rol con ese código.',
        },
    )
}

export function createRolesService(client: HttpClient = httpClient): RolesService {
    return {
        async createRole(input: CreateRoleInput, token: string): Promise<CreateRoleResponseDto> {
            const payload: CreateRoleRequestDto = {
                codigoDRol: input.code.trim().toUpperCase(),
                descripcionDRol: input.description.trim(),
            }

            try {
                const response = await client.post<CreateRoleResponseDto>(
                    PERSIST_ROLE_ENDPOINT,
                    payload,
                    { token },
                )
                if (!isValidCreateRoleResponse(response)) {
                    throw new RoleError(
                        'SERVER_ERROR',
                        'La respuesta recibida del servidor al crear el rol no es válida.',
                    )
                }
                return {
                    codigoDRol: response.codigoDRol,
                    descripcionDRol: response.descripcionDRol,
                }
            } catch (error) {
                if (error instanceof RoleError) {
                    throw error
                }
                if (error instanceof HttpError) {
                    throw mapHttpErrorToRoleError(error)
                }
                throw new RoleError(
                    'SERVER_ERROR',
                    'No se pudo crear el rol en este momento. Inténtalo de nuevo.',
                )
            }
        },
    }
}

export const rolesService: RolesService = createRolesService()
