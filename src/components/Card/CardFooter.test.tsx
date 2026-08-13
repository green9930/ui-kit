import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardFooter } from './CardFooter'
import '../../styles/tokens.css'

describe('CardFooter', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<CardFooter>바닥</CardFooter>)
    expect(screen.getByText('바닥').tagName).toBe('DIV')
  })

  // `padding={0}` vs 미지정 — 이유는 CardHeader.test.tsx의 같은 테스트 주석 참고.
  it('declares the padding custom property for padding=0 but not when padding is omitted', () => {
    const { rerender } = render(<CardFooter padding={0}>바닥</CardFooter>)
    let el = screen.getByText('바닥')
    expect(el.style.getPropertyValue('--uikit-card-footer-padding')).toBe('var(--uikit-space-0)')

    rerender(<CardFooter>바닥</CardFooter>)
    el = screen.getByText('바닥')
    expect(el.style.getPropertyValue('--uikit-card-footer-padding')).toBe('')
  })

  it('resolves padding through the card padding token by default', () => {
    render(<CardFooter>바닥</CardFooter>)
    const computed = getComputedStyle(screen.getByText('바닥'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      expect(computed[side]).toBe('var(--uikit-card-footer-padding)')
    }
    // 그 채널의 기본값은 폴백이 아니라 클래스 규칙이 직접 선언한다(아래 중첩 테스트
    // 참고) — Task 1의 --uikit-card-padding까지 이어지는지 여기서 확인한다.
    expect(computed.getPropertyValue('--uikit-card-footer-padding')).toBe(
      'var(--uikit-card-padding)',
    )
  })

  /*
   * 리뷰 1라운드 — 커스텀 프로퍼티는 **상속된다.** 기본값을 `var(--uikit-card-footer-padding,
   * var(--uikit-card-padding))`처럼 폴백으로만 두면, padding을 준 바깥 CardFooter 안에
   * 같은 종류가 중첩될 때(카드 안의 카드) 안쪽이 자기 prop을 주지 않았는데도 바깥의
   * 인라인 선언을 상속받아 조용히 그 여백으로 렌더된다(실측: 바깥 12 → 안쪽 48px).
   * 채널 이름을 컴포넌트마다 나눈 것은 종류가 다른 중첩만 막고 같은 종류는 못 막는다.
   * .footer 클래스가 값을 직접 선언하면 안쪽은 자기 클래스 규칙에서 값을 받는다.
   */
  it('does not leak its padding into a nested CardFooter that declares none', () => {
    render(
      <CardFooter padding={12} data-testid="outer">
        <CardFooter data-testid="inner" />
      </CardFooter>,
    )
    const outer = screen.getByTestId('outer')
    const inner = screen.getByTestId('inner')

    expect(getComputedStyle(outer).getPropertyValue('--uikit-card-footer-padding')).toBe(
      'var(--uikit-space-12)',
    )
    // 안쪽은 인라인 선언이 없고(prop을 안 줬다) 상속값도 받지 않는다 — 자기 클래스가
    // 선언한 기본값이 이긴다.
    expect(inner.style.getPropertyValue('--uikit-card-footer-padding')).toBe('')
    expect(getComputedStyle(inner).getPropertyValue('--uikit-card-footer-padding')).toBe(
      'var(--uikit-card-padding)',
    )
  })

  // 나머지 절반 — 클래스가 기본값을 선언해도 중첩된 쪽이 자기 padding을 주면 인라인
  // style이 여전히 이겨야 한다(그러지 않으면 위 수정이 prop 자체를 죽인 것이다).
  it('still applies padding on a nested CardFooter that declares one', () => {
    render(
      <CardFooter padding={12} data-testid="outer">
        <CardFooter padding={2} data-testid="inner" />
      </CardFooter>,
    )
    const inner = screen.getByTestId('inner')
    expect(getComputedStyle(inner).getPropertyValue('--uikit-card-footer-padding')).toBe(
      'var(--uikit-space-2)',
    )
  })

  // 스펙 §2-3 — 푸터는 위쪽에 그린다(헤더의 거울상). 아래쪽에 그리면 카드 맨 밑에
  // 선이 하나 더 생긴다.
  it('draws a top divider by default and none at the bottom', () => {
    render(<CardFooter>바닥</CardFooter>)
    const el = screen.getByText('바닥')
    expect(el).not.toHaveAttribute('data-divider')
    const computed = getComputedStyle(el)
    expect(computed.borderTopStyle).toBe('solid')
    expect(computed.borderTopWidth).toBe('var(--uikit-border-width-thin)')
    expect(computed.borderTopColor).toBe('var(--uikit-color-border)')
    expect(computed.borderBottomStyle).toBe('none')
  })

  it('turns the divider off with divider={false}', () => {
    render(<CardFooter divider={false}>바닥</CardFooter>)
    const el = screen.getByText('바닥')
    expect(el).toHaveAttribute('data-divider', 'false')
    expect(getComputedStyle(el).borderTopWidth).toBe('0px')
  })

  it('lets a consumer class win the internal padding declaration', () => {
    render(<CardFooter padding={4} className="consumer-footer-override" />)
    const el = document.querySelector('.consumer-footer-override') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-footer-override { padding: 3rem; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).paddingTop).toBe('48px')
  })

  it('renders <footer> in place of the wrapper when asChild is set', () => {
    render(
      <CardFooter asChild data-testid="footer">
        <footer>바닥</footer>
      </CardFooter>,
    )
    expect(screen.getByTestId('footer').tagName).toBe('FOOTER')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<CardFooter ref={ref}>바닥</CardFooter>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<CardFooter className="extra">바닥</CardFooter>)
    expect(screen.getByText('바닥').className).toMatch(/\bextra$/)
  })
})
