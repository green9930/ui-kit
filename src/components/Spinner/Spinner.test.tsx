import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Spinner } from './Spinner'
import '../../styles/tokens.css'

describe('Spinner', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('exposes role=status with the default "Loading" accessible name', () => {
    render(<Spinner />)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
  })

  it('lets a custom aria-label override the accessible name', () => {
    render(<Spinner aria-label="파일 업로드 중" />)
    expect(screen.getByRole('status', { name: '파일 업로드 중' })).toBeInTheDocument()
  })

  // Avatar가 겪은 이중 발화 버그(같은 이름이 두 경로로 노출)의 재발을 막는
  // 회귀 테스트다. role="status"는 accname의 "name from content" 대상이
  // 아니라서(button/link/heading 등 한정 목록에 없음) 화면에 없는 텍스트
  // 자식을 이름의 출처로 쓸 수 없다 — aria-label이 유일한 경로이고, 텍스트
  // 자식 자체가 없으니 두 번째 발화 경로가 구조적으로 없다.
  it('carries the name only via aria-label, with no text child that could be read a second time', () => {
    render(<Spinner aria-label="로딩" />)
    const spinner = screen.getByRole('status')
    expect(spinner).toHaveAttribute('aria-label', '로딩')
    expect(spinner).toBeEmptyDOMElement()
  })

  it('defaults to size md and colorScheme primary', () => {
    render(<Spinner data-testid="spinner" />)
    const spinner = screen.getByTestId('spinner')
    expect(spinner).toHaveAttribute('data-size', 'md')
    expect(spinner).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects size and colorScheme in data attributes', () => {
    render(<Spinner data-testid="spinner" size="lg" colorScheme="danger" />)
    const spinner = screen.getByTestId('spinner')
    expect(spinner).toHaveAttribute('data-size', 'lg')
    expect(spinner).toHaveAttribute('data-scheme', 'danger')
  })

  it('maps each size to its own token', () => {
    const { rerender } = render(<Spinner data-testid="spinner" size="sm" />)
    expect(getComputedStyle(screen.getByTestId('spinner')).width).toBe(
      'var(--uikit-spinner-size-sm)',
    )

    rerender(<Spinner data-testid="spinner" size="md" />)
    expect(getComputedStyle(screen.getByTestId('spinner')).width).toBe(
      'var(--uikit-spinner-size-md)',
    )

    rerender(<Spinner data-testid="spinner" size="lg" />)
    expect(getComputedStyle(screen.getByTestId('spinner')).width).toBe(
      'var(--uikit-spinner-size-lg)',
    )
  })

  // plan.md 스킴 슬롯 매핑: Spinner는 solid-bg가 아니라 ghost-fg를 읽는다(페이지
  // 배경 위에 놓이므로 텍스트급 대비가 필요하다는 근거). color는 shorthand가 아닌
  // 단순 속성이라 var() 참조 문자열이 그대로 보존된다.
  it('reads --uikit-scheme-ghost-fg for its color, not a solid-bg slot', () => {
    render(<Spinner data-testid="spinner" colorScheme="secondary" />)
    expect(getComputedStyle(screen.getByTestId('spinner')).color).toBe(
      'var(--uikit-scheme-ghost-fg)',
    )
  })

  // 리뷰 라운드 1 M14 — 스펙 §4-4가 명시적으로 부르는 유일한 시각 속성(테두리 2px)이
  // 이전까지 검증되지 않았다. 리뷰 라운드 1에서는 border-width shorthand가 var()와
  // 만나 무너지는 걸 CSSOM 직접 읽기로 우회했는데, 리뷰 라운드 2 N2 — border-width는
  // shorthand고 border-top-width 같은 방향별 longhand는 var()가 있어도 정상 동작한다
  // (Spinner.module.css 주석 참고). CSS를 네 변 longhand로 바꾸고 나니 평범한
  // getComputedStyle로도 검증되고, 이건 CSSOM 직접 읽기보다 엄격하다 — CSSOM 읽기는
  // "이 규칙이 이 엘리먼트를 겨냥해 그 토큰을 선언한다"까지만 증명하고 캐스케이드에서
  // 실제로 이겼는지는 증명하지 못하는데, getComputedStyle은 캐스케이드 결과 자체를
  // 읽으므로 그 한계가 없다.
  it('declares a 2px border via --uikit-spinner-border on every edge, with the top edge cut away', () => {
    render(<Spinner data-testid="spinner" />)
    const computed = getComputedStyle(screen.getByTestId('spinner'))
    expect(computed.borderTopWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderRightWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderBottomWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderLeftWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderStyle).toBe('solid')
    // "transparent" 키워드는 실제 브라우저와 동일하게 rgba(0, 0, 0, 0)으로 정규화되어
    // 계산된다 — border-color처럼 var()가 낀 값이 아니라 리터럴 키워드라 이 속성은
    // 깨지지 않고 정상적으로 계산된다.
    expect(computed.borderTopColor).toBe('rgba(0, 0, 0, 0)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Spinner data-testid="spinner" className="consumer-override" />)
    const spinner = screen.getByTestId('spinner')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(spinner).width).toBe('999px')
  })

  it('forwards ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Spinner ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('merges className after its own classes', () => {
    render(<Spinner data-testid="spinner" className="extra" />)
    expect(screen.getByTestId('spinner').className).toMatch(/\bextra$/)
  })

  it('spreads native props', () => {
    render(<Spinner data-testid="spinner" aria-describedby="hint" />)
    expect(screen.getByTestId('spinner')).toHaveAttribute('aria-describedby', 'hint')
  })

  // jsdom은 prefers-reduced-motion 미디어 피처를 매칭하지 않으므로(:hover와 같은
  // 한계) getComputedStyle로 "축소된 애니메이션"을 직접 검증할 수 없다. 대신
  // --uikit-duration-spin 자체가 회전 애니메이션의 duration으로 쓰이고 있다는
  // 선언을 CSSOM에서 확인한다 — 이 토큰이 reduced-motion에서 0.01ms가 아니라
  // 1.5s로 떨어지도록 tokens.css가 이미 예외처리했으므로, Spinner가 그 토큰을
  // 그대로 참조하기만 하면 별도 오버라이드 없이도 정지하지 않는다는 것을
  // tokens.css 쪽 값과 함께 보면 증명할 수 있다(이 파일 하나만으로는 "참조한다"
  // 까지만 증명한다).
  // animation-duration은 longhand라 var() 참조가 그대로 보존된다(shorthand로 쓰면
  // jsdom이 "auto"로 무너뜨린다 — Spinner.module.css 주석 참고).
  it('drives its rotation from --uikit-duration-spin (the token tokens.css keeps alive under reduced motion)', () => {
    render(<Spinner data-testid="spinner" />)
    const computed = getComputedStyle(screen.getByTestId('spinner'))
    expect(computed.animationDuration).toBe('var(--uikit-duration-spin)')
  })
})
