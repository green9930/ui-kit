import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AspectRatio } from './AspectRatio'
import '../../styles/tokens.css'

describe('AspectRatio', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('defaults to a 16/9 ratio when none is given', () => {
    render(<AspectRatio data-testid="box" />)
    expect(getComputedStyle(screen.getByTestId('box')).aspectRatio).toBe('var(--uikit-aspect-ratio, 16 / 9)')
  })

  it('sets the ratio as a CSS custom property from the ratio prop', () => {
    render(<AspectRatio ratio={4 / 3} data-testid="box" />)
    expect(screen.getByTestId('box').style.getPropertyValue('--uikit-aspect-ratio')).toBe(
      String(4 / 3),
    )
  })

  it('renders children inside the ratio box', () => {
    render(
      <AspectRatio>
        <img src="/photo.jpg" alt="사진" />
      </AspectRatio>,
    )
    expect(screen.getByAltText('사진')).toBeInTheDocument()
  })

  it('merges an explicit style prop with the ratio custom property', () => {
    render(<AspectRatio ratio={1} style={{ backgroundColor: 'red' }} data-testid="box" />)
    const box = screen.getByTestId('box')
    expect(box.style.backgroundColor).toBe('red')
    expect(box.style.getPropertyValue('--uikit-aspect-ratio')).toBe('1')
  })

  it('lets a consumer class win over the internal width rule (Layer 2 — className override)', () => {
    render(<AspectRatio className="consumer-override" data-testid="box" />)
    const box = screen.getByTestId('box')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 200px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(box).width).toBe('200px')
  })

  it('forwards ref to the root div', () => {
    const ref = createRef<HTMLDivElement>()
    render(<AspectRatio ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<AspectRatio className="extra" data-testid="box" />)
    expect(screen.getByTestId('box').className).toMatch(/\bextra$/)
  })

  it('spreads native props', () => {
    render(<AspectRatio data-testid="box" aria-hidden="true" />)
    expect(screen.getByTestId('box')).toHaveAttribute('aria-hidden', 'true')
  })
})
