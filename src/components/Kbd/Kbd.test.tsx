import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Kbd } from './Kbd'
import '../../styles/tokens.css'

describe('Kbd', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a <kbd> element with its children', () => {
    render(<Kbd>Ctrl</Kbd>)
    expect(screen.getByText('Ctrl').tagName).toBe('KBD')
  })

  it('defaults to size sm', () => {
    render(<Kbd>Ctrl</Kbd>)
    expect(screen.getByText('Ctrl')).toHaveAttribute('data-size', 'sm')
  })

  it('reflects size in a data attribute', () => {
    render(<Kbd size="md">Ctrl</Kbd>)
    expect(screen.getByText('Ctrl')).toHaveAttribute('data-size', 'md')
  })

  it('always uses the monospace font token', () => {
    render(<Kbd>Ctrl</Kbd>)
    expect(getComputedStyle(screen.getByText('Ctrl')).fontFamily).toBe(
      'var(--uikit-font-family-mono, monospace)',
    )
  })

  it("reuses Badge/Tag's height ladder for its size steps", () => {
    render(<Kbd size="md">Ctrl</Kbd>)
    expect(getComputedStyle(screen.getByText('Ctrl')).height).toBe('var(--uikit-badge-height-md)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Kbd className="consumer-override">Ctrl</Kbd>)
    const kbd = screen.getByText('Ctrl')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(kbd).height).toBe('999px')
  })

  it('renders the child element when asChild is set', () => {
    render(
      <Kbd asChild size="md">
        <span>⌘</span>
      </Kbd>,
    )
    const el = screen.getByText('⌘')
    expect(el.tagName).toBe('SPAN')
    expect(el).toHaveAttribute('data-size', 'md')
  })

  it('forwards ref to the kbd element', () => {
    const ref = createRef<HTMLElement>()
    render(<Kbd ref={ref}>Ctrl</Kbd>)
    expect(ref.current?.tagName).toBe('KBD')
  })

  it('merges className after its own classes', () => {
    render(<Kbd className="extra">Ctrl</Kbd>)
    expect(screen.getByText('Ctrl').className).toMatch(/\bextra$/)
  })
})
