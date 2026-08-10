import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Label } from './Label'
import '../../styles/tokens.css'

describe('Label', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // Button/Checkbox와 동일한 회귀 테스트. `.label[data-size='md']`처럼 `:where()` 없이
  // 남으면 (0,2,0)이라 소비자의 단일 class((0,1,0))가 항상 진다.
  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Label className="consumer-override">이름</Label>)
    const label = screen.getByText('이름')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        font-size: 40px;
      }
    `
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(label).fontSize).toBe('40px')
  })

  it('renders its children', () => {
    render(<Label>이름</Label>)
    expect(screen.getByText('이름')).toBeInTheDocument()
  })

  it('defaults to size md', () => {
    render(<Label>이름</Label>)
    expect(screen.getByText('이름').closest('label')).toHaveAttribute('data-size', 'md')
  })

  // 2026-08-10 결정 회귀 테스트. Label은 공유 타입 스케일(--uikit-font-size-*)이
  // 아니라 전용 컴포넌트 토큰(--uikit-label-font-size-*, 10/12/14px)을 읽는다 —
  // 10px 단계가 공유 스케일에는 없기 때문이다(tokens.css 주석 참고). jsdom은
  // var()를 실제 값으로 계산하지 않고 참조 문자열을 그대로 돌려준다
  // (IconButton.test.tsx와 동일한 실측 확인) — 그래서 정확한 픽셀 대신 정확한
  // 토큰을 읽는지를 검증한다.
  it.each([
    ['sm', 'var(--uikit-label-font-size-sm)'],
    ['md', 'var(--uikit-label-font-size-md)'],
    ['lg', 'var(--uikit-label-font-size-lg)'],
  ] as const)('uses the right font-size token at size=%s', (size, expectedVar) => {
    render(<Label size={size}>이름</Label>)
    expect(getComputedStyle(screen.getByText('이름')).fontSize).toBe(expectedVar)
  })

  // 위 테스트는 "Label 전용 토큰을 읽는가"만 확인하고, 그 토큰이 실제로 10/12/14px
  // 값을 갖는지는 확인하지 못한다 — 토큰 이름만 맞고 값은 옛 스케일(12/14/16px)에
  // 머물러 있어도 위 테스트는 통과한다. tokens.css에 정의된 실제 rem 값까지
  // 고정한다.
  it.each([
    ['sm', '0.625rem'],
    ['md', '0.75rem'],
    ['lg', '0.875rem'],
  ] as const)('resolves the label-font-size token to %s at size=%s', (size, expectedRem) => {
    render(<Label size={size}>이름</Label>)
    const label = screen.getByText('이름').closest('label') as HTMLElement
    const varName = `--uikit-label-font-size-${size}`
    const resolved = getComputedStyle(label).getPropertyValue(varName).trim()
    expect(resolved).toBe(expectedRem)
  })

  it('connects to a form control via htmlFor', () => {
    render(<Label htmlFor="email">이메일</Label>)
    expect(screen.getByText('이메일').closest('label')).toHaveAttribute('for', 'email')
  })

  // isRequired 표식은 시각 장치일 뿐이다 — 의미(필수)는 연결된 컨트롤의 aria-required가
  // 담당하므로, 마커 자체는 접근성 트리에서 빠져 있어야 스크린리더가 "별표"를 잡음으로
  // 읽지 않는다.
  it('renders the required marker as decoration only, hidden from the accessibility tree', () => {
    render(<Label isRequired data-testid="label">이름</Label>)
    const label = screen.getByTestId('label')
    const marker = label.querySelector('[aria-hidden="true"]')
    expect(marker).not.toBeNull()
    expect(marker?.textContent).toContain('*')
  })

  it('does not render a marker when isRequired is false', () => {
    render(<Label data-testid="label">이름</Label>)
    const label = screen.getByTestId('label')
    expect(label.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  // Label은 htmlFor로 외부 컨트롤을 가리킬 뿐 감싸지 않으므로 자체 isDisabled prop이
  // 없다 — "폼 컨트롤을 따라간다"는 상태는 소비자가 data-disabled를 직접 얹었을 때만
  // 반영된다. 실제로 상태가 있다고 주장하는 지점은 색이다(cursor는 부가적인 신호일
  // 뿐이라 색만 확인하면 놓칠 수 있는 회귀를 잡는다).
  it('dims when a consumer mirrors the form control state via data-disabled', () => {
    render(<Label data-disabled data-testid="label">이름</Label>)
    const label = screen.getByTestId('label')
    const computed = getComputedStyle(label)
    expect(computed.cursor).toBe('not-allowed')
    expect(computed.color).toBe('var(--uikit-color-disabled-fg)')
  })

  it('forwards ref to the label element', () => {
    const ref = createRef<HTMLLabelElement>()
    render(<Label ref={ref}>이름</Label>)
    expect(ref.current).toBeInstanceOf(HTMLLabelElement)
  })

  it('spreads native props', () => {
    render(<Label data-testid="name-label">이름</Label>)
    expect(screen.getByTestId('name-label')).toBeInTheDocument()
  })

  it('merges className after its own classes', () => {
    render(<Label className="extra">이름</Label>)
    expect((screen.getByText('이름').closest('label') as HTMLElement).className).toMatch(/\bextra$/)
  })
})
