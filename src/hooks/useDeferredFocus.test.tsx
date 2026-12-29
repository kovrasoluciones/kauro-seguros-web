import { useRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useDeferredFocus } from './useDeferredFocus'

interface HarnessProps {
    disabled: boolean
    scheduleOnClick?: boolean
}

function DeferredFocusHarness({ disabled }: HarnessProps) {
    const inputRef = useRef<HTMLInputElement>(null)
    const { scheduleFocus } = useDeferredFocus(disabled)

    return (
        <div>
            <input ref={inputRef} aria-label="Campo objetivo" disabled={disabled} />
            <button type="button" onClick={() => scheduleFocus(inputRef.current)}>
                Programar foco
            </button>
        </div>
    )
}

describe('useDeferredFocus', () => {
    it('aplica el foco una sola vez cuando el campo deja de estar deshabilitado', async () => {
        const user = userEvent.setup()
        const { rerender } = render(<DeferredFocusHarness disabled={true} />)

        const input = screen.getByLabelText('Campo objetivo')
        await user.click(screen.getByRole('button', { name: 'Programar foco' }))
        expect(input).not.toHaveFocus()

        rerender(<DeferredFocusHarness disabled={false} />)
        expect(input).toHaveFocus()

        input.blur()
        expect(input).not.toHaveFocus()

        rerender(<DeferredFocusHarness disabled={false} />)
        expect(input).not.toHaveFocus()
    })
})
