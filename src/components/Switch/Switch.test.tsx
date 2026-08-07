import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Switch } from './Switch'
import '../../styles/tokens.css'

describe('Switch', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal size rule on the root label (Layer 2 — className override)', () => {
    render(<Switch className="consumer-override" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement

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

  it('exposes the switch role via role="switch" on the native checkbox input', () => {
    render(<Switch />)
    const input = screen.getByRole('switch')
    expect(input.tagName).toBe('INPUT')
    expect(input).toHaveAttribute('type', 'checkbox')
  })

  it('renders unchecked by default', () => {
    render(<Switch />)
    expect(screen.getByRole('switch')).not.toBeChecked()
  })

  it('is uncontrolled and toggles internal state when checked is omitted', async () => {
    const user = userEvent.setup()
    render(<Switch defaultChecked={false} />)
    const switchEl = screen.getByRole('switch')
    await user.click(switchEl)
    expect(switchEl).toBeChecked()
  })

  it('is controlled and does not toggle on its own when checked is provided', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Switch checked={false} onChange={onChange} />)
    const switchEl = screen.getByRole('switch')
    await user.click(switchEl)
    expect(switchEl).not.toBeChecked()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('reflects size and colorScheme as data attributes on the root label', () => {
    render(<Switch size="lg" colorScheme="success" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement
    expect(root).toHaveAttribute('data-size', 'lg')
    expect(root).toHaveAttribute('data-scheme', 'success')
  })

  it('reflects labelPlacement as a data attribute', () => {
    render(<Switch labelPlacement="start">알림 받기</Switch>)
    expect(screen.getByRole('switch').closest('label')).toHaveAttribute(
      'data-label-placement',
      'start',
    )
  })

  it('renders the label text passed as children', () => {
    render(<Switch>알림 받기</Switch>)
    expect(screen.getByText('알림 받기')).toBeInTheDocument()
  })

  it('forwards ref to the native input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Switch ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<Switch disabled defaultChecked={false} />)
    const switchEl = screen.getByRole('switch')
    await user.click(switchEl)
    expect(switchEl).not.toBeChecked()
    expect(switchEl).toBeDisabled()
  })
})
