import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PasswordInput } from './PasswordInput'

describe('PasswordInput', () => {
    it('propaga cambios de texto y alterna visibilidad en modo no controlado', async () => {
        const onChange = vi.fn<(value: string) => void>()
        const user = userEvent.setup()

        render(
            <div>
                <label htmlFor="pwd">Contraseña</label>
                <PasswordInput
                    id="pwd"
                    name="password"
                    value=""
                    onChange={onChange}
                    placeholder="Introduce tu contraseña"
                />
            </div>,
        )

        const input = screen.getByLabelText('Contraseña')
        const toggleButton = screen.getByRole('button', { name: 'Mostrar contraseña' })

        expect(input).toHaveAttribute('type', 'password')
        expect(toggleButton).toHaveAttribute('aria-pressed', 'false')

        await user.type(input, 'A')
        expect(onChange).toHaveBeenCalledWith('A')

        await user.click(toggleButton)
        expect(input).toHaveAttribute('type', 'text')
        expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
        expect(input).toHaveAttribute('type', 'password')
        expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveAttribute(
            'aria-pressed',
            'false',
        )
    })

    it('soporta modo controlado mediante visible y onVisibleChange', async () => {
        const onVisibleChange = vi.fn<(visible: boolean) => void>()
        const user = userEvent.setup()

        const { rerender } = render(
            <div>
                <label htmlFor="pwd-ctrl">Contraseña</label>
                <PasswordInput
                    id="pwd-ctrl"
                    name="password"
                    value="secreto"
                    onChange={vi.fn()}
                    visible={false}
                    onVisibleChange={onVisibleChange}
                />
            </div>,
        )

        const input = screen.getByLabelText('Contraseña')
        expect(input).toHaveAttribute('type', 'password')

        await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
        expect(onVisibleChange).toHaveBeenCalledWith(true)
        expect(input).toHaveAttribute('type', 'password')

        rerender(
            <div>
                <label htmlFor="pwd-ctrl">Contraseña</label>
                <PasswordInput
                    id="pwd-ctrl"
                    name="password"
                    value="secreto"
                    onChange={vi.fn()}
                    visible={true}
                    onVisibleChange={onVisibleChange}
                />
            </div>,
        )

        expect(input).toHaveAttribute('type', 'text')
        expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('reenvía ref y conserva atributos de accesibilidad y estado disabled', () => {
        const inputRef = createRef<HTMLInputElement>()

        const { rerender } = render(
            <div>
                <label htmlFor="pwd-a11y">Contraseña</label>
                <PasswordInput
                    ref={inputRef}
                    id="pwd-a11y"
                    name="password"
                    value=""
                    onChange={vi.fn()}
                    invalid={true}
                    describedBy="pwd-hint pwd-error"
                />
            </div>,
        )

        const input = screen.getByLabelText('Contraseña')
        expect(input).toHaveAttribute('aria-invalid', 'true')
        expect(input).toHaveAttribute('aria-describedby', 'pwd-hint pwd-error')
        expect(input).toHaveClass('input-error')

        inputRef.current?.focus()
        expect(input).toHaveFocus()

        rerender(
            <div>
                <label htmlFor="pwd-a11y">Contraseña</label>
                <PasswordInput
                    ref={inputRef}
                    id="pwd-a11y"
                    name="password"
                    value=""
                    onChange={vi.fn()}
                    disabled={true}
                />
            </div>,
        )

        expect(input).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBeDisabled()
    })
})
