import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardBody } from './CardBody'
import '../../styles/tokens.css'

describe('CardBody', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<CardBody>본문</CardBody>)
    expect(screen.getByText('본문').tagName).toBe('DIV')
  })

  // `padding={0}` vs 미지정 — 이유는 CardHeader.test.tsx의 같은 테스트 주석 참고.
  it('declares the padding custom property for padding=0 but not when padding is omitted', () => {
    const { rerender } = render(<CardBody padding={0}>본문</CardBody>)
    let el = screen.getByText('본문')
    expect(el.style.getPropertyValue('--uikit-card-body-padding')).toBe('var(--uikit-space-0)')

    rerender(<CardBody padding={1.5}>본문</CardBody>)
    el = screen.getByText('본문')
    expect(el.style.getPropertyValue('--uikit-card-body-padding')).toBe('var(--uikit-space-1-5)')

    rerender(<CardBody>본문</CardBody>)
    el = screen.getByText('본문')
    expect(el.style.getPropertyValue('--uikit-card-body-padding')).toBe('')
  })

  it('resolves padding through the card padding token by default', () => {
    render(<CardBody>본문</CardBody>)
    const computed = getComputedStyle(screen.getByText('본문'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      expect(computed[side]).toBe('var(--uikit-card-body-padding)')
    }
    // 그 채널의 기본값은 폴백이 아니라 클래스 규칙이 직접 선언한다(아래 중첩 테스트
    // 참고) — Task 1의 --uikit-card-padding까지 이어지는지 여기서 확인한다.
    expect(computed.getPropertyValue('--uikit-card-body-padding')).toBe(
      'var(--uikit-card-padding)',
    )
  })

  /*
   * 리뷰 1라운드 — 커스텀 프로퍼티는 **상속된다.** 기본값을 `var(--uikit-card-body-padding,
   * var(--uikit-card-padding))`처럼 폴백으로만 두면, padding을 준 바깥 CardBody 안에
   * 같은 종류가 중첩될 때(카드 안의 카드) 안쪽이 자기 prop을 주지 않았는데도 바깥의
   * 인라인 선언을 상속받아 조용히 그 여백으로 렌더된다(실측: 바깥 12 → 안쪽 48px).
   * 채널 이름을 컴포넌트마다 나눈 것은 종류가 다른 중첩만 막고 같은 종류는 못 막는다.
   * .body 클래스가 값을 직접 선언하면 안쪽은 자기 클래스 규칙에서 값을 받는다.
   */
  it('does not leak its padding into a nested CardBody that declares none', () => {
    render(
      <CardBody padding={12} data-testid="outer">
        <CardBody data-testid="inner" />
      </CardBody>,
    )
    const outer = screen.getByTestId('outer')
    const inner = screen.getByTestId('inner')

    expect(getComputedStyle(outer).getPropertyValue('--uikit-card-body-padding')).toBe(
      'var(--uikit-space-12)',
    )
    // 안쪽은 인라인 선언이 없고(prop을 안 줬다) 상속값도 받지 않는다 — 자기 클래스가
    // 선언한 기본값이 이긴다.
    expect(inner.style.getPropertyValue('--uikit-card-body-padding')).toBe('')
    expect(getComputedStyle(inner).getPropertyValue('--uikit-card-body-padding')).toBe(
      'var(--uikit-card-padding)',
    )
  })

  // 나머지 절반 — 클래스가 기본값을 선언해도 중첩된 쪽이 자기 padding을 주면 인라인
  // style이 여전히 이겨야 한다(그러지 않으면 위 수정이 prop 자체를 죽인 것이다).
  it('still applies padding on a nested CardBody that declares one', () => {
    render(
      <CardBody padding={12} data-testid="outer">
        <CardBody padding={2} data-testid="inner" />
      </CardBody>,
    )
    const inner = screen.getByTestId('inner')
    expect(getComputedStyle(inner).getPropertyValue('--uikit-card-body-padding')).toBe(
      'var(--uikit-space-2)',
    )
  })

  // 구분선은 CardHeader/CardFooter만 그린다 — 본문까지 그리면 헤더 아래에 선이 겹쳐
  // 2px가 되거나 헤더 없는 카드에서 본문 위에만 선이 뜬다.
  it('draws no divider of its own', () => {
    render(<CardBody>본문</CardBody>)
    const computed = getComputedStyle(screen.getByText('본문'))
    // 선언이 없을 때 border-style의 초기값은 none이다(실측).
    expect(computed.borderTopStyle).toBe('none')
    expect(computed.borderBottomStyle).toBe('none')
  })

  it('lets a consumer class win the internal padding declaration', () => {
    render(<CardBody padding={4} className="consumer-body-override" />)
    const el = document.querySelector('.consumer-body-override') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-body-override { padding: 3rem; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).paddingTop).toBe('48px')
  })

  it('renders <section> in place of the wrapper when asChild is set', () => {
    render(
      <CardBody asChild data-testid="section">
        <section>본문</section>
      </CardBody>,
    )
    expect(screen.getByTestId('section').tagName).toBe('SECTION')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<CardBody ref={ref}>본문</CardBody>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<CardBody className="extra">본문</CardBody>)
    expect(screen.getByText('본문').className).toMatch(/\bextra$/)
  })
})
