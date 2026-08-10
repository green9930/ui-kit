import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Heading, type HeadingLevel } from './Heading'
import '../../styles/tokens.css'

describe('Heading', () => {
  it('renders the semantic tag matching level', () => {
    render(<Heading level={2}>제목</Heading>)
    expect(screen.getByRole('heading', { level: 2 }).tagName).toBe('H2')
  })

  it('derives size from level when size is omitted', () => {
    render(<Heading level={1}>제목</Heading>)
    expect(screen.getByRole('heading')).toHaveAttribute('data-size', '4xl')
  })

  it('lets an explicit size override the level-derived default', () => {
    render(
      <Heading level={2} size="sm">
        작게 보이는 h2
      </Heading>,
    )
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.tagName).toBe('H2')
    expect(heading).toHaveAttribute('data-size', 'sm')
  })

  it('reflects weight in a data attribute', () => {
    render(
      <Heading level={3} weight="normal">
        제목
      </Heading>,
    )
    expect(screen.getByRole('heading', { level: 3 })).toHaveAttribute('data-weight', 'normal')
  })

  it('applies -webkit-line-clamp when truncate is set', () => {
    render(
      <Heading level={1} truncate={2}>
        아주 긴 제목이 두 줄까지만 보여야 합니다
      </Heading>,
    )
    const heading = screen.getByRole('heading')
    expect(getComputedStyle(heading).display).toBe('-webkit-box')
    expect(heading.style.getPropertyValue('--uikit-line-clamp')).toBe('2')
  })

  // Fix 1 C2 — asChild가 있던 시절 이 자리에는 "asChild를 켜면 heading 의미를
  // 잃고 div로 렌더된다"를 정상 동작으로 못박은 테스트가 있었다. asChild 자체를
  // 뺐으니(스펙 §4-2 판정) 그 파괴적 경로가 아예 존재하지 않는다는 것과, 클램프된
  // 값을 벗어난 level이 들어와도 heading 시맨틱이 유효하게 유지되는지를 대신
  // 검증한다(Fix 1 M5).
  it('clamps an out-of-range level to a valid heading tag instead of rendering an invalid one', () => {
    render(<Heading level={7 as HeadingLevel}>범위 밖 level</Heading>)
    const heading = screen.getByRole('heading', { level: 6 })
    expect(heading.tagName).toBe('H6')
    expect(heading).toHaveAttribute('data-size', 'md')
  })

  // Fix 1 라운드 2 신규 Minor — clampLevel이 Math.round/Math.max/Math.min만 쓰면
  // NaN이 섞이는 순간(Number.isFinite 가드 없이) 클램프 자체가 NaN을 반환해
  // <hNaN>이 렌더된다 — level=7을 막으려던 것과 같은 실패가 다른 입력 경로로
  // 재발한다. NaN이 들어와도 유효한 heading 태그(가장 보수적인 1)로 떨어지는지
  // 확인한다.
  it('falls back to level 1 when level is not a finite number (NaN)', () => {
    render(<Heading level={NaN as unknown as HeadingLevel}>숫자가 아닌 level</Heading>)
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.tagName).toBe('H1')
    expect(heading).toHaveAttribute('data-size', '4xl')
  })

  it('forwards ref to the heading element', () => {
    const ref = createRef<HTMLHeadingElement>()
    render(<Heading level={4} ref={ref}>제목</Heading>)
    expect(ref.current).toBeInstanceOf(HTMLHeadingElement)
  })

  it('merges className after its own classes', () => {
    render(<Heading level={1} className="extra">제목</Heading>)
    expect(screen.getByRole('heading').className).toMatch(/\bextra$/)
  })
})
