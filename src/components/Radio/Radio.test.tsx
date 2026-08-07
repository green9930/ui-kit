import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Radio } from './Radio'
import '../../styles/tokens.css'

describe('Radio', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal size rule on the root label (Layer 2 — className override)', () => {
    render(<Radio className="consumer-override" />)
    const root = screen.getByRole('radio').closest('label') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        gap: 999px;
      }
    `
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(root).gap).toBe('999px')
  })

  it('renders unchecked by default', () => {
    render(<Radio />)
    expect(screen.getByRole('radio')).not.toBeChecked()
  })

  it('is uncontrolled and toggles internal state when checked is omitted', async () => {
    const user = userEvent.setup()
    render(<Radio defaultChecked={false} />)
    const radio = screen.getByRole('radio')
    await user.click(radio)
    expect(radio).toBeChecked()
  })

  it('is controlled and does not toggle on its own when checked is provided', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Radio checked={false} onChange={onChange} />)
    const radio = screen.getByRole('radio')
    await user.click(radio)
    expect(radio).not.toBeChecked()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('passes value through for use inside a radio group', () => {
    render(<Radio value="option-a" name="group" />)
    expect(screen.getByRole('radio')).toHaveAttribute('value', 'option-a')
  })

  it('reflects size and colorScheme as data attributes on the root label', () => {
    render(<Radio size="lg" colorScheme="danger" />)
    const root = screen.getByRole('radio').closest('label') as HTMLElement
    expect(root).toHaveAttribute('data-size', 'lg')
    expect(root).toHaveAttribute('data-scheme', 'danger')
  })

  it('marks invalid with aria-invalid on the input and a data attribute on the root', () => {
    render(<Radio isInvalid />)
    const radio = screen.getByRole('radio')
    expect(radio).toHaveAttribute('aria-invalid', 'true')
    expect(radio.closest('label')).toHaveAttribute('data-invalid', 'true')
  })

  it('renders the label text passed as children', () => {
    render(<Radio>옵션 A</Radio>)
    expect(screen.getByText('옵션 A')).toBeInTheDocument()
  })

  it('forwards ref to the native input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Radio ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<Radio disabled defaultChecked={false} />)
    const radio = screen.getByRole('radio')
    await user.click(radio)
    expect(radio).not.toBeChecked()
    expect(radio).toBeDisabled()
  })

  it('behaves as a native radio group — only one stays checked', async () => {
    const user = userEvent.setup()
    function Group() {
      return (
        <div>
          <Radio name="plan" defaultChecked value="free" aria-label="free" />
          <Radio name="plan" value="pro" aria-label="pro" />
        </div>
      )
    }
    render(<Group />)
    const [free, pro] = screen.getAllByRole('radio')
    expect(free).toBeChecked()
    await user.click(pro)
    expect(pro).toBeChecked()
    expect(free).not.toBeChecked()
  })
})
