import type { ApiViolation } from '../services/httpClient'

export interface MappedViolationsResult<TField extends string> {
    fieldErrors: Partial<Record<TField, string>>
    unmappedMessages: string[]
}

function extractViolationFieldName(rawField?: string): string | null {
    if (typeof rawField !== 'string') {
        return null
    }
    const trimmed = rawField.trim()
    if (trimmed === '') {
        return null
    }
    const segments = trimmed.split('.')
    const lastSegment = segments[segments.length - 1]?.trim() ?? ''
    return lastSegment === '' ? null : lastSegment
}

export function mapApiViolations<TField extends string>(
    violations: readonly ApiViolation[],
    fieldMap: Readonly<Record<string, TField>>,
): MappedViolationsResult<TField> {
    const fieldMessageLists: Partial<Record<TField, string[]>> = {}
    const unmappedMessages: string[] = []
    const unmappedSeen = new Set<string>()

    for (const violation of violations) {
        const message = typeof violation.message === 'string' ? violation.message.trim() : ''
        if (message === '') {
            continue
        }

        const fieldName = extractViolationFieldName(violation.field)
        if (fieldName !== null && Object.prototype.hasOwnProperty.call(fieldMap, fieldName)) {
            const mappedField = fieldMap[fieldName]
            const existing = fieldMessageLists[mappedField] ?? []
            if (!existing.includes(message)) {
                existing.push(message)
                fieldMessageLists[mappedField] = existing
            }
            continue
        }

        if (!unmappedSeen.has(message)) {
            unmappedSeen.add(message)
            unmappedMessages.push(message)
        }
    }

    const fieldErrors: Partial<Record<TField, string>> = {}
    for (const field of Object.keys(fieldMessageLists) as TField[]) {
        const messages = fieldMessageLists[field]
        if (messages && messages.length > 0) {
            fieldErrors[field] = messages.join(' ')
        }
    }

    return {
        fieldErrors,
        unmappedMessages,
    }
}
