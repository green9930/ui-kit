import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Code } from './Code'
import '../../styles/tokens.css'

describe('Code', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a bare <code> for the inline variant (default)', () => {
    render(<Code>const x = 1</Code>)
    const code = screen.getByText('const x = 1')
    expect(code.tagName).toBe('CODE')
    expect(code.parentElement?.tagName).not.toBe('PRE')
  })

  it('renders <pre><code> for the block variant', () => {
    render(<Code variant="block">const x = 1</Code>)
    const inner = screen.getByText('const x = 1')
    expect(inner.tagName).toBe('CODE')
    expect(inner.parentElement?.tagName).toBe('PRE')
  })

  it('reflects variant in a data attribute on the outer/root element', () => {
    render(<Code variant="block">code</Code>)
    const pre = screen.getByText('code').parentElement as HTMLElement
    expect(pre).toHaveAttribute('data-variant', 'block')
  })

  it('always uses the monospace font token regardless of variant', () => {
    render(<Code>inline</Code>)
    expect(getComputedStyle(screen.getByText('inline')).fontFamily).toBe(
      'var(--uikit-font-family-mono, monospace)',
    )
  })

  it('lets a consumer class win over the internal variant rule (Layer 2 — className override)', () => {
    render(<Code className="consumer-override">code</Code>)
    const code = screen.getByText('code')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { font-family: Arial; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(code).fontFamily).toBe('Arial')
  })

  it('forwards ref to the code element for the inline variant', () => {
    const ref = createRef<HTMLElement>()
    render(<Code ref={ref}>code</Code>)
    expect(ref.current?.tagName).toBe('CODE')
  })

  it('forwards ref to the pre element for the block variant', () => {
    const ref = createRef<HTMLElement>()
    render(
      <Code ref={ref} variant="block">
        code
      </Code>,
    )
    expect(ref.current?.tagName).toBe('PRE')
  })

  it('merges className after its own classes', () => {
    render(<Code className="extra">code</Code>)
    expect(screen.getByText('code').className).toMatch(/\bextra$/)
  })
})
