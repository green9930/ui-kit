import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Stack } from './Stack'
import '../../styles/tokens.css'

describe('Stack', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<Stack>내용</Stack>)
    expect(screen.getByText('내용').tagName).toBe('DIV')
  })

  it('defaults to direction column with no wrap', () => {
    render(<Stack>내용</Stack>)
    const el = screen.getByText('내용')
    expect(el).toHaveAttribute('data-direction', 'column')
    expect(el).not.toHaveAttribute('data-wrap')
  })

  it('reflects direction/align/justify/wrap in data attributes', () => {
    render(
      <Stack direction="row" align="center" justify="between" wrap>
        내용
      </Stack>,
    )
    const el = screen.getByText('내용')
    expect(el).toHaveAttribute('data-direction', 'row')
    expect(el).toHaveAttribute('data-align', 'center')
    expect(el).toHaveAttribute('data-justify', 'between')
    expect(el).toHaveAttribute('data-wrap', 'true')
  })

  // gap={0}과 gap 미지정은 다르다 — 0은 --uikit-space-0을 인라인으로 선언하고,
  // 미지정은 변수 자체가 없어야 CSS 폴백(0)이 대신 적용된다.
  it('declares the gap custom property for gap=0 but not when gap is omitted', () => {
    const { rerender } = render(<Stack gap={0}>내용</Stack>)
    let el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-stack-gap')).toBe('var(--uikit-space-0)')

    rerender(<Stack>내용</Stack>)
    el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-stack-gap')).toBe('')
  })

  it('maps a fractional gap token to its hyphenated custom property name', () => {
    render(<Stack gap={1.5}>내용</Stack>)
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-stack-gap')).toBe('var(--uikit-space-1-5)')
  })

  // Layer 2(className) 회귀 테스트 — Text/Button과 같은 패턴. jsdom은 cascade layer를
  // 모델링하지 않으므로 이 테스트는 "specificity가 (0,1,0)으로 낮게 고정돼 있다"만
  // 증명한다. 실제 `@layer uikit` 우선순위 계약(레이어 안 규칙은 소스 순서와 무관하게
  // 항상 진다)은 jsdom으로 검증 불가능해 브라우저에서 별도로 확인했다(보고서 참고).
  it('lets a consumer class win the internal gap declaration', () => {
    render(<Stack gap={4} className="consumer-gap-override" />)
    const el = document.querySelector('.consumer-gap-override') as HTMLElement
    // jsdom은 var()가 든 값을 실제로 치환하지 않고, 캐스케이드에서 이긴 선언의 원문
    // 텍스트를 그대로 돌려준다 — 그래서 우리 쪽 규칙이 이기고 있을 땐 폴백까지 포함한
    // 전체 선언 텍스트가 보인다. 이 값이 소비자 규칙 주입 후 그 규칙의 텍스트('2rem')로
    // 바뀌는지가 "어느 선언이 이겼는가"를 증명하는 지점이다.
    expect(getComputedStyle(el).gap).toBe('var(--uikit-stack-gap, 0)')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-gap-override { gap: 2rem; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).gap).toBe('2rem')
  })

  it('renders <ul> in place of the wrapper when asChild is set', () => {
    render(
      <Stack asChild gap={2} data-testid="list">
        <ul>
          <li>a</li>
        </ul>
      </Stack>,
    )
    const list = screen.getByTestId('list')
    expect(list.tagName).toBe('UL')
    expect(list.style.getPropertyValue('--uikit-stack-gap')).toBe('var(--uikit-space-2)')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Stack ref={ref}>내용</Stack>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Stack className="extra">내용</Stack>)
    expect(screen.getByText('내용').className).toMatch(/\bextra$/)
  })
})
