import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Badge } from './Badge'
import '../../styles/tokens.css'

describe('Badge', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders its children in a span', () => {
    render(<Badge>New</Badge>)
    expect(screen.getByText('New').tagName).toBe('SPAN')
  })

  it('defaults to subtle / md / primary', () => {
    render(<Badge>New</Badge>)
    const badge = screen.getByText('New')
    expect(badge).toHaveAttribute('data-variant', 'subtle')
    expect(badge).toHaveAttribute('data-size', 'md')
    expect(badge).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects variant, size, and colorScheme in data attributes', () => {
    render(
      <Badge variant="outline" size="lg" colorScheme="danger">
        위험
      </Badge>,
    )
    const badge = screen.getByText('위험')
    expect(badge).toHaveAttribute('data-variant', 'outline')
    expect(badge).toHaveAttribute('data-size', 'lg')
    expect(badge).toHaveAttribute('data-scheme', 'danger')
  })

  it('marks isRound with a data attribute and actually applies full radius', () => {
    render(<Badge isRound>New</Badge>)
    const badge = screen.getByText('New')
    expect(badge).toHaveAttribute('data-round', 'true')
    expect(getComputedStyle(badge).borderRadius).toBe('var(--uikit-radius-full)')
  })

  // Fix 1과 동일한 회귀 테스트 패턴 — .badge[data-size='md']처럼 컴파운드 selector로
  // 남으면 (0,2,0)이라 소비자의 단일 class가 항상 진다.
  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Badge className="consumer-override">New</Badge>)
    const badge = screen.getByText('New')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(badge).height).toBe('999px')
  })

  it('renders the child element when asChild is set', () => {
    render(
      <Badge asChild colorScheme="success">
        <a href="/status">활성</a>
      </Badge>,
    )
    const link = screen.getByRole('link', { name: '활성' })
    expect(link).toHaveAttribute('data-scheme', 'success')
  })

  it('forwards ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Badge ref={ref}>New</Badge>)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('merges className after its own classes', () => {
    render(<Badge className="extra">New</Badge>)
    expect(screen.getByText('New').className).toMatch(/\bextra$/)
  })
})
