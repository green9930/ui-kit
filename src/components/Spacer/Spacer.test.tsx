import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Spacer } from './Spacer'
import '../../styles/tokens.css'

describe('Spacer', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders an aria-hidden div', () => {
    const { container } = render(<Spacer data-testid="spacer" />)
    const el = container.firstElementChild as HTMLElement
    expect(el.tagName).toBe('DIV')
    expect(el).toHaveAttribute('aria-hidden', 'true')
  })

  it('grows to fill remaining space when size is omitted', () => {
    const { container } = render(<Spacer />)
    const el = container.firstElementChild as HTMLElement
    expect(el).not.toHaveAttribute('data-sized')
    expect(getComputedStyle(el).flexGrow).toBe('1')
  })

  it('defaults axis to vertical', () => {
    const { container } = render(<Spacer />)
    expect((container.firstElementChild as HTMLElement)).toHaveAttribute('data-axis', 'vertical')
  })

  it('switches to a fixed height on the vertical axis when size is set', () => {
    const { container } = render(<Spacer size={4} axis="vertical" />)
    const el = container.firstElementChild as HTMLElement
    expect(el).toHaveAttribute('data-sized', 'true')
    expect(el.style.getPropertyValue('--uikit-spacer-size')).toBe('var(--uikit-space-4)')
    expect(getComputedStyle(el).flexGrow).toBe('0')
    expect(getComputedStyle(el).height).toBe('var(--uikit-spacer-size)')
  })

  it('applies size to width on the horizontal axis', () => {
    const { container } = render(<Spacer size={2} axis="horizontal" />)
    const el = container.firstElementChild as HTMLElement
    expect(getComputedStyle(el).width).toBe('var(--uikit-spacer-size)')
  })

  it('applies size to both width and height when axis is both', () => {
    const { container } = render(<Spacer size={2} axis="both" />)
    const el = container.firstElementChild as HTMLElement
    expect(getComputedStyle(el).width).toBe('var(--uikit-spacer-size)')
    expect(getComputedStyle(el).height).toBe('var(--uikit-spacer-size)')
  })

  it('declares no size variable when size is omitted', () => {
    const { container } = render(<Spacer />)
    const el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue('--uikit-spacer-size')).toBe('')
  })

  // M2(Fix round 1) — size={0}과 size 미지정을 실제로 구분하는지 직접 확인한다.
  // 코드(spaceVar 호출을 `size === undefined`로만 가드)는 이미 맞았지만, 이전
  // 라운드 테스트에는 size=0 케이스 자체가 없었다.
  it('declares the size custom property and switches to sized mode for size=0', () => {
    const { container } = render(<Spacer size={0} axis="vertical" />)
    const el = container.firstElementChild as HTMLElement
    expect(el).toHaveAttribute('data-sized', 'true')
    expect(el.style.getPropertyValue('--uikit-spacer-size')).toBe('var(--uikit-space-0)')
  })

  // Layer 2(className) 회귀 테스트 — Stack/Text와 같은 패턴.
  it('lets a consumer class win the internal height declaration', () => {
    const { container } = render(<Spacer size={4} axis="vertical" className="consumer-spacer-override" />)
    const el = container.firstElementChild as HTMLElement
    expect(getComputedStyle(el).height).toBe('var(--uikit-spacer-size)')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-spacer-override { height: 5rem; }`
    document.head.appendChild(consumerStyle)

    // 소비자 규칙은 var()를 안 쓰는 순수 값이라 jsdom이 실제로 단위를 해석해 px로
    // 정규화한 계산값을 돌려준다(기본 root font-size 16px 기준 5rem = 80px) —
    // 우리 쪽 var() 선언이 원문 텍스트 그대로 나오는 것과 대조된다.
    expect(getComputedStyle(el).height).toBe('80px')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Spacer ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('lets a consumer override aria-hidden via props', () => {
    const { container } = render(<Spacer aria-hidden="false" />)
    expect((container.firstElementChild as HTMLElement)).toHaveAttribute('aria-hidden', 'false')
  })
})
