import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardHeader } from './CardHeader'
import '../../styles/tokens.css'

describe('CardHeader', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<CardHeader>제목</CardHeader>)
    expect(screen.getByText('제목').tagName).toBe('DIV')
  })

  /*
   * 스펙 §2-2 — `padding={0}`과 미지정은 달라야 한다. 미지정이면 인라인 커스텀
   * 프로퍼티를 아예 선언하지 않아 CSS 폴백(--uikit-card-padding)이 살아나고,
   * `padding={0}`이면 var(--uikit-space-0)이 그 폴백을 덮는다. 구현이 `if (padding)`
   * 같은 truthiness 체크를 쓰면 0이 falsy라 두 경우가 같아지고 여기서 걸린다.
   */
  it('declares the padding custom property for padding=0 but not when padding is omitted', () => {
    const { rerender } = render(<CardHeader padding={0}>제목</CardHeader>)
    let el = screen.getByText('제목')
    expect(el.style.getPropertyValue('--uikit-card-header-padding')).toBe('var(--uikit-space-0)')

    rerender(<CardHeader padding={8}>제목</CardHeader>)
    el = screen.getByText('제목')
    expect(el.style.getPropertyValue('--uikit-card-header-padding')).toBe('var(--uikit-space-8)')

    rerender(<CardHeader>제목</CardHeader>)
    el = screen.getByText('제목')
    expect(el.style.getPropertyValue('--uikit-card-header-padding')).toBe('')
  })

  // 그 인라인 프로퍼티를 실제로 읽는 선언이 캐스케이드에서 이겼는지 — 폴백 사슬이
  // --uikit-card-padding(Task 1의 새 토큰)으로 이어지는지까지 네 방향 전부 확인한다.
  it('resolves padding through the card padding token by default', () => {
    render(<CardHeader>제목</CardHeader>)
    const computed = getComputedStyle(screen.getByText('제목'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      expect(computed[side]).toBe('var(--uikit-card-header-padding)')
    }
    // 그 채널의 기본값은 폴백이 아니라 클래스 규칙이 직접 선언한다(아래 중첩 테스트
    // 참고) — Task 1의 --uikit-card-padding까지 이어지는지 여기서 확인한다.
    expect(computed.getPropertyValue('--uikit-card-header-padding')).toBe(
      'var(--uikit-card-padding)',
    )
  })

  /*
   * 리뷰 1라운드 — 커스텀 프로퍼티는 **상속된다.** 기본값을 `var(--uikit-card-header-padding,
   * var(--uikit-card-padding))`처럼 폴백으로만 두면, padding을 준 바깥 CardHeader 안에
   * 같은 종류가 중첩될 때(카드 안의 카드) 안쪽이 자기 prop을 주지 않았는데도 바깥의
   * 인라인 선언을 상속받아 조용히 그 여백으로 렌더된다(실측: 바깥 12 → 안쪽 48px).
   * 채널 이름을 컴포넌트마다 나눈 것은 종류가 다른 중첩만 막고 같은 종류는 못 막는다.
   * .header 클래스가 값을 직접 선언하면 안쪽은 자기 클래스 규칙에서 값을 받는다.
   */
  it('does not leak its padding into a nested CardHeader that declares none', () => {
    render(
      <CardHeader padding={12} data-testid="outer">
        <CardHeader data-testid="inner" />
      </CardHeader>,
    )
    const outer = screen.getByTestId('outer')
    const inner = screen.getByTestId('inner')

    expect(getComputedStyle(outer).getPropertyValue('--uikit-card-header-padding')).toBe(
      'var(--uikit-space-12)',
    )
    // 안쪽은 인라인 선언이 없고(prop을 안 줬다) 상속값도 받지 않는다 — 자기 클래스가
    // 선언한 기본값이 이긴다.
    expect(inner.style.getPropertyValue('--uikit-card-header-padding')).toBe('')
    expect(getComputedStyle(inner).getPropertyValue('--uikit-card-header-padding')).toBe(
      'var(--uikit-card-padding)',
    )
  })

  // 나머지 절반 — 클래스가 기본값을 선언해도 중첩된 쪽이 자기 padding을 주면 인라인
  // style이 여전히 이겨야 한다(그러지 않으면 위 수정이 prop 자체를 죽인 것이다).
  it('still applies padding on a nested CardHeader that declares one', () => {
    render(
      <CardHeader padding={12} data-testid="outer">
        <CardHeader padding={2} data-testid="inner" />
      </CardHeader>,
    )
    const inner = screen.getByTestId('inner')
    expect(getComputedStyle(inner).getPropertyValue('--uikit-card-header-padding')).toBe(
      'var(--uikit-space-2)',
    )
  })

  // 스펙 §2-3 — 구분선이 기본 참이다.
  it('draws a bottom divider by default', () => {
    render(<CardHeader>제목</CardHeader>)
    const el = screen.getByText('제목')
    expect(el).not.toHaveAttribute('data-divider')
    const computed = getComputedStyle(el)
    expect(computed.borderBottomStyle).toBe('solid')
    expect(computed.borderBottomWidth).toBe('var(--uikit-border-width-thin)')
    expect(computed.borderBottomColor).toBe('var(--uikit-color-border)')
  })

  // divider={false}는 뒤에 오는 규칙이 앞 규칙을 실제로 덮어야 성립한다 —
  // 두 규칙의 소스 순서가 뒤집히면 여기서 걸린다.
  it('turns the divider off with divider={false}', () => {
    render(<CardHeader divider={false}>제목</CardHeader>)
    const el = screen.getByText('제목')
    expect(el).toHaveAttribute('data-divider', 'false')
    expect(getComputedStyle(el).borderBottomWidth).toBe('0px')
  })

  // Layer 2(className) 회귀 테스트 — Container와 같은 패턴. 소비자 쪽은 var()가 없는
  // 순수 값으로 `padding` 숏핸드를 쓰므로 jsdom이 정상 확장해 48px로 정규화한다.
  it('lets a consumer class win the internal padding declaration', () => {
    render(<CardHeader padding={4} className="consumer-header-override" />)
    const el = document.querySelector('.consumer-header-override') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-header-override { padding: 3rem; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).paddingTop).toBe('48px')
  })

  it('renders <header> in place of the wrapper when asChild is set', () => {
    render(
      <CardHeader asChild divider={false} data-testid="header">
        <header>제목</header>
      </CardHeader>,
    )
    const header = screen.getByTestId('header')
    expect(header.tagName).toBe('HEADER')
    expect(header).toHaveAttribute('data-divider', 'false')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<CardHeader ref={ref}>제목</CardHeader>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<CardHeader className="extra">제목</CardHeader>)
    expect(screen.getByText('제목').className).toMatch(/\bextra$/)
  })
})
