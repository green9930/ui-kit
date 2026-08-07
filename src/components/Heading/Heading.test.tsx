import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Heading } from './Heading'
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
    expect(heading.style.getPropertyValue('--uikit-text-line-clamp')).toBe('2')
  })

  it('renders the child element when asChild is set, keeping level out of the DOM tag', () => {
    render(
      <Heading level={2} asChild>
        <div>div로 렌더링된 Heading</div>
      </Heading>,
    )
    const el = screen.getByText('div로 렌더링된 Heading')
    expect(el.tagName).toBe('DIV')
    expect(el).toHaveAttribute('data-size', '3xl')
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
