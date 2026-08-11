import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Sticky } from './Sticky'
import '../../styles/tokens.css'

describe('Sticky', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with position: sticky', () => {
    const { container } = render(<Sticky>내용</Sticky>)
    const el = container.firstElementChild as HTMLElement
    expect(el.tagName).toBe('DIV')
    expect(getComputedStyle(el).position).toBe('sticky')
  })

  it('defaults to position=top and zIndex=sticky', () => {
    const { container } = render(<Sticky>내용</Sticky>)
    const el = container.firstElementChild as HTMLElement
    expect(el).toHaveAttribute('data-position', 'top')
    expect(el.style.getPropertyValue('--uikit-sticky-z-index')).toBe('var(--uikit-z-sticky)')
  })

  it('maps zIndex to the matching --uikit-z-* token', () => {
    const { container } = render(<Sticky zIndex="modal">내용</Sticky>)
    const el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue('--uikit-sticky-z-index')).toBe('var(--uikit-z-modal)')
  })

  it('declares the offset custom property for offset=0 but not when offset is omitted', () => {
    const { container, rerender } = render(<Sticky offset={0}>내용</Sticky>)
    let el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue('--uikit-sticky-offset')).toBe('var(--uikit-space-0)')

    rerender(<Sticky>내용</Sticky>)
    el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue('--uikit-sticky-offset')).toBe('')
  })

  it('switches the offset side with position', () => {
    const { container } = render(
      <Sticky position="bottom" offset={4}>
        내용
      </Sticky>,
    )
    const el = container.firstElementChild as HTMLElement
    expect(getComputedStyle(el).bottom).toBe('var(--uikit-sticky-offset, 0)')
    expect(getComputedStyle(el).top).toBe('auto')
  })

  // Layer 2(className) 회귀 테스트 — Stack/Text와 같은 패턴.
  it('lets a consumer class win the internal z-index declaration', () => {
    const { container } = render(<Sticky className="consumer-sticky-override">내용</Sticky>)
    const el = container.firstElementChild as HTMLElement
    expect(getComputedStyle(el).zIndex).toBe('var(--uikit-sticky-z-index, var(--uikit-z-sticky))')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-sticky-override { z-index: 42; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).zIndex).toBe('42')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Sticky ref={ref}>내용</Sticky>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    const { container } = render(<Sticky className="extra">내용</Sticky>)
    expect((container.firstElementChild as HTMLElement).className).toMatch(/\bextra$/)
  })
})
