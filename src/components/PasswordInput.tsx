import { useState } from 'react'
import type { Ref } from 'react'
import './PasswordInput.css'

export interface PasswordInputProps {
    ref?: Ref<HTMLInputElement>
    id: string
    name: string
    value: string
    onChange: (value: string) => void
    autoComplete?: string
    placeholder?: string
    disabled?: boolean
    invalid?: boolean
    describedBy?: string
    visible?: boolean
    onVisibleChange?: (visible: boolean) => void
}

export function PasswordInput({
    ref,
    id,
    name,
    value,
    onChange,
    autoComplete,
    placeholder,
    disabled = false,
    invalid = false,
    describedBy,
    visible,
    onVisibleChange,
}: PasswordInputProps) {
    const [internalVisible, setInternalVisible] = useState(false)
    const isControlled = visible !== undefined
    const isVisible = isControlled ? visible : internalVisible

    const handleToggle = () => {
        const nextVisible = !isVisible
        if (!isControlled) {
            setInternalVisible(nextVisible)
        }
        onVisibleChange?.(nextVisible)
    }

    return (
        <div className="password-wrapper">
            <input
                ref={ref}
                id={id}
                name={name}
                type={isVisible ? 'text' : 'password'}
                autoComplete={autoComplete}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                disabled={disabled}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className={invalid ? 'input-error' : undefined}
            />
            <button
                type="button"
                className="password-toggle"
                onClick={handleToggle}
                disabled={disabled}
                aria-pressed={isVisible}
                aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
                {isVisible ? (
                    <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.77 21.77 0 0 1-2.16 3.19" />
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                ) : (
                    <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                    </svg>
                )}
                <span>{isVisible ? 'Ocultar' : 'Mostrar'}</span>
            </button>
        </div>
    )
}
