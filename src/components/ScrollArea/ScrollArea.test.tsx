import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { ScrollArea } from './ScrollArea'
import { findCssRule } from '../../../test-utils/findCssRule'
import '../../styles/tokens.css'

describe('ScrollArea', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    const { container } = render(<ScrollArea>내용</ScrollArea>)
    expect(container.firstElementChild?.tagName).toBe('DIV')
  })

  // 하드파트: hideScrollbar 여부와 무관하게 키보드로 진입 가능해야 한다.
  it('is keyboard-focusable by default (tabIndex 0)', () => {
    const { container } = render(<ScrollArea>내용</ScrollArea>)
    expect(container.firstElementChild).toHaveAttribute('tabindex', '0')
  })

  it('lets a consumer override tabIndex explicitly', () => {
    const { container } = render(<ScrollArea tabIndex={-1}>내용</ScrollArea>)
    expect(container.firstElementChild).toHaveAttribute('tabindex', '-1')
  })

  it('defaults to vertical-only scrolling', () => {
    const { container } = render(<ScrollArea>내용</ScrollArea>)
    const el = container.firstElementChild as HTMLElement
    expect(el).toHaveAttribute('data-axis', 'vertical')
    expect(getComputedStyle(el).overflowY).toBe('auto')
    expect(getComputedStyle(el).overflowX).toBe('hidden')
  })

  it('reflects axis=horizontal and axis=both in overflow behavior', () => {
    const { container: horizontal } = render(<ScrollArea axis="horizontal">내용</ScrollArea>)
    const h = horizontal.firstElementChild as HTMLElement
    expect(getComputedStyle(h).overflowX).toBe('auto')
    expect(getComputedStyle(h).overflowY).toBe('hidden')

    const { container: both } = render(<ScrollArea axis="both">내용</ScrollArea>)
    const b = both.firstElementChild as HTMLElement
    expect(getComputedStyle(b).overflowX).toBe('auto')
    expect(getComputedStyle(b).overflowY).toBe('auto')
  })

  it('declares the maxHeight custom property only when provided', () => {
    const { container, rerender } = render(<ScrollArea maxHeight="20rem">내용</ScrollArea>)
    let el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue('--uikit-scrollarea-max-height')).toBe('20rem')

    rerender(<ScrollArea>내용</ScrollArea>)
    el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue('--uikit-scrollarea-max-height')).toBe('')
  })

  // hideScrollbar가 overflow는 건드리지 않고 시각적 표시만 지우는지 확인한다 —
  // jsdom의 cssstyle이 scrollbar-width를 getComputedStyle로 노출하지 않을 수 있어
  // (신생 CSS 프로퍼티) CSSOM 규칙 자체를 findCssRule로 직접 읽는다.
  it('declares scrollbar-hiding rules without touching overflow', () => {
    const { container } = render(<ScrollArea hideScrollbar>내용</ScrollArea>)
    const el = container.firstElementChild as HTMLElement
    expect(el).toHaveAttribute('data-hide-scrollbar', 'true')
    expect(getComputedStyle(el).overflowY).toBe('auto')

    const rule = findCssRule(el.className, 'data-hide-scrollbar')
    expect(rule).toBeDefined()
    expect(rule?.style.getPropertyValue('scrollbar-width')).toBe('none')
  })

  // Layer 2(className) 회귀 테스트 — Stack/Text와 같은 패턴.
  it('lets a consumer class win the internal max-height declaration', () => {
    const { container } = render(
      <ScrollArea maxHeight="10rem" className="consumer-scrollarea-override">
        내용
      </ScrollArea>,
    )
    const el = container.firstElementChild as HTMLElement
    expect(getComputedStyle(el).maxHeight).toBe('var(--uikit-scrollarea-max-height, none)')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-scrollarea-override { max-height: 30rem; }`
    document.head.appendChild(consumerStyle)

    // 소비자 값은 var() 없는 순수 길이라 jsdom이 실제로 단위를 해석해 px 계산값을
    // 돌려준다(30rem = 480px, 기본 root font-size 16px 기준).
    expect(getComputedStyle(el).maxHeight).toBe('480px')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<ScrollArea ref={ref}>내용</ScrollArea>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    const { container } = render(<ScrollArea className="extra">내용</ScrollArea>)
    expect((container.firstElementChild as HTMLElement).className).toMatch(/\bextra$/)
  })
})
