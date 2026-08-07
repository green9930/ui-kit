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

  // asChild는 <pre><code> 이중 구조를 대신 만들어주지 않는다 — 소비자가 이미 자기
  // 구조(예: 신택스 하이라이터의 pre)를 가진 엘리먼트를 통째로 넘기면 그걸 그대로
  // 클론한다.
  it('renders the child element as-is when asChild is set, without injecting a nested code', () => {
    render(
      <Code asChild variant="block">
        <pre data-testid="highlighter">
          <code>highlighted</code>
        </pre>
      </Code>,
    )
    const pre = screen.getByTestId('highlighter')
    expect(pre).toHaveAttribute('data-variant', 'block')
    // Code 자신이 만든 blockInner 래퍼가 끼어들지 않았는지 — 자식이 이미 가진 code
    // 하나만 있어야 한다.
    expect(pre.querySelectorAll('code')).toHaveLength(1)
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
