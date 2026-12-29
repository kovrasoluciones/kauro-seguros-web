export const SECURITY_ADMIN_ROLES = ['ROLBYADMIN', 'ROLGESSEGU'] as const

function decodeBase64Url(segment: string): string | null {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/')
    const remainder = normalized.length % 4
    if (remainder === 1) {
        return null
    }
    const padded = remainder === 0 ? normalized : `${normalized}${'='.repeat(4 - remainder)}`

    try {
        const binaryString = atob(padded)
        const bytes = new Uint8Array(binaryString.length)
        for (let index = 0; index < binaryString.length; index += 1) {
            bytes[index] = binaryString.charCodeAt(index)
        }
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    } catch {
        return null
    }
}

export function extractJwtGroups(token: string | null | undefined): string[] {
    if (typeof token !== 'string') {
        return []
    }
    const trimmed = token.trim()
    if (trimmed === '') {
        return []
    }
    const parts = trimmed.split('.')
    if (parts.length !== 3 || parts[1] === '') {
        return []
    }

    const decoded = decodeBase64Url(parts[1])
    if (decoded === null) {
        return []
    }

    let payload: unknown
    try {
        payload = JSON.parse(decoded) as unknown
    } catch {
        return []
    }

    if (typeof payload !== 'object' || payload === null) {
        return []
    }

    const groups = (payload as { groups?: unknown }).groups
    if (!Array.isArray(groups)) {
        return []
    }

    const seen = new Set<string>()
    const normalizedGroups: string[] = []
    for (const entry of groups) {
        if (typeof entry !== 'string') {
            continue
        }
        const role = entry.trim().toUpperCase()
        if (role !== '' && !seen.has(role)) {
            seen.add(role)
            normalizedGroups.push(role)
        }
    }
    return normalizedGroups
}

export function hasAnyRole(
    token: string | null | undefined,
    allowedRoles: readonly string[],
): boolean {
    if (allowedRoles.length === 0) {
        return false
    }
    const userRoles = new Set(extractJwtGroups(token))
    if (userRoles.size === 0) {
        return false
    }
    return allowedRoles.some((role) => userRoles.has(role.trim().toUpperCase()))
}

export function canAccessSecurityModule(token: string | null | undefined): boolean {
    return hasAnyRole(token, SECURITY_ADMIN_ROLES)
}
