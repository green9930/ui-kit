import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Grid } from './Grid'
import '../../styles/tokens.css'

describe('Grid', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<Grid>내용</Grid>)
    expect(screen.getByText('내용').tagName).toBe('DIV')
  })

  it('builds a fixed track list when columns is a number', () => {
    render(<Grid columns={3}>내용</Grid>)
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-template-columns')).toBe(
      'repeat(3, minmax(0, 1fr))',
    )
  })

  it('builds an auto-fill track list from minItemWidth alone (columns omitted)', () => {
    render(<Grid minItemWidth="12rem">내용</Grid>)
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-template-columns')).toBe(
      'repeat(auto-fill, minmax(12rem, 1fr))',
    )
  })

  it("builds an auto-fill track list when columns='auto-fill' and minItemWidth is given", () => {
    render(
      <Grid columns="auto-fill" minItemWidth="200px">
        내용
      </Grid>,
    )
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-template-columns')).toBe(
      'repeat(auto-fill, minmax(200px, 1fr))',
    )
  })

  // 하드파트: columns(숫자)와 minItemWidth가 함께 오면 숫자가 이긴다(Grid.tsx 주석 참고).
  it('lets a numeric columns win over a conflicting minItemWidth', () => {
    render(
      <Grid columns={4} minItemWidth="12rem">
        내용
      </Grid>,
    )
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-template-columns')).toBe(
      'repeat(4, minmax(0, 1fr))',
    )
  })

  // auto-fill인데 minItemWidth가 없으면 커스텀 프로퍼티 자체를 선언하지 않는다 —
  // minmax 하한 없는 auto-fill은 의미가 없어 CSS 기본값(none)에 맡긴다.
  it("declares no template-columns when columns='auto-fill' has no minItemWidth", () => {
    render(<Grid columns="auto-fill">내용</Grid>)
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-template-columns')).toBe('')
  })

  it('declares no template-columns when neither columns nor minItemWidth is given', () => {
    render(<Grid>내용</Grid>)
    const el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-template-columns')).toBe('')
  })

  it('declares gap=0 explicitly but omits the variable entirely when gap is unset', () => {
    const { rerender } = render(<Grid gap={0}>내용</Grid>)
    let el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-gap')).toBe('var(--uikit-space-0)')

    rerender(<Grid>내용</Grid>)
    el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-grid-gap')).toBe('')
  })

  it('sets each gap-family custom property independently based on the given props', () => {
    render(
      <Grid gap={4} columnGap={8} data-testid="grid">
        내용
      </Grid>,
    )
    const el = screen.getByTestId('grid')
    expect(el.style.getPropertyValue('--uikit-grid-gap')).toBe('var(--uikit-space-4)')
    expect(el.style.getPropertyValue('--uikit-grid-column-gap')).toBe('var(--uikit-space-8)')
    expect(el.style.getPropertyValue('--uikit-grid-row-gap')).toBe('')
    // column-gap/row-gap 선언 자체는 `var(--uikit-grid-column-gap, var(--uikit-grid-gap, 0))`
    // 처럼 중첩된 var() 폴백 체인이다. jsdom의 cssstyle은 var()가 포함된 값을 실제로
    // 치환하지 않고 "이 프로퍼티를 선언한 규칙이 하나뿐이니 그 원문 텍스트"만 그대로
    // 돌려준다 — 그래서 columnGap이 있든 없든 이 값은 항상 스타일시트에 적힌 정적
    // 텍스트와 같다. 즉 이 중첩 폴백이 실제로 "columnGap 우선, 없으면 gap"으로
    // *해석*되는지는 jsdom이 증명할 수 없는 영역이다(실제 렌더링 엔진의 used-value
    // 계산이 필요하다) — 브라우저에서 직접 확인했다(보고서 참고). 여기서 증명 가능한
    // 것은 JS 쪽 책임(prop → 올바른 커스텀 프로퍼티 이름/값 매핑)뿐이라 그것만 검증한다.
    expect(getComputedStyle(el).columnGap).toBe(
      'var(--uikit-grid-column-gap, var(--uikit-grid-gap, 0))',
    )
    expect(getComputedStyle(el).rowGap).toBe('var(--uikit-grid-row-gap, var(--uikit-grid-gap, 0))')
  })

  it('reflects align/justify in data attributes', () => {
    render(
      <Grid align="center" justify="between">
        내용
      </Grid>,
    )
    const el = screen.getByText('내용')
    expect(el).toHaveAttribute('data-align', 'center')
    expect(el).toHaveAttribute('data-justify', 'between')
  })

  // Layer 2(className) 회귀 테스트 — Stack/Text와 같은 패턴.
  it('lets a consumer class win the internal columnGap declaration', () => {
    render(<Grid columnGap={4} className="consumer-grid-override" />)
    const el = document.querySelector('.consumer-grid-override') as HTMLElement
    expect(getComputedStyle(el).columnGap).toBe(
      'var(--uikit-grid-column-gap, var(--uikit-grid-gap, 0))',
    )

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-grid-override { column-gap: 3rem; }`
    document.head.appendChild(consumerStyle)

    // 소비자 값은 var() 없는 순수 길이라 jsdom이 실제로 단위를 해석해 px 계산값을
    // 돌려준다(3rem = 48px, 기본 root font-size 16px 기준).
    expect(getComputedStyle(el).columnGap).toBe('48px')
  })

  it('renders <ul> in place of the wrapper when asChild is set', () => {
    render(
      <Grid asChild columns={2} data-testid="list">
        <ul>
          <li>a</li>
        </ul>
      </Grid>,
    )
    const list = screen.getByTestId('list')
    expect(list.tagName).toBe('UL')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Grid ref={ref}>내용</Grid>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Grid className="extra">내용</Grid>)
    expect(screen.getByText('내용').className).toMatch(/\bextra$/)
  })
})
