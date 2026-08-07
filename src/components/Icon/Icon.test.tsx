import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Icon } from './Icon'
import '../../styles/tokens.css'

describe('Icon', () => {
  it('clones the given svg and applies the size class', () => {
    render(
      <Icon size="lg" data-testid="icon">
        <svg viewBox="0 0 24 24">
          <path d="M0 0h24v24H0z" />
        </svg>
      </Icon>,
    )
    const icon = screen.getByTestId('icon')
    expect(icon.tagName).toBe('svg')
    expect(icon).toHaveAttribute('data-size', 'lg')
  })

  it('is hidden from assistive tech by default (decorative usage)', () => {
    render(
      <Icon data-testid="icon">
        <svg viewBox="0 0 24 24" />
      </Icon>,
    )
    expect(screen.getByTestId('icon')).toHaveAttribute('aria-hidden', 'true')
  })

  it('exposes itself to assistive tech when given an aria-label (standalone usage)', () => {
    render(
      <Icon aria-label="설정">
        <svg viewBox="0 0 24 24" />
      </Icon>,
    )
    const icon = screen.getByRole('img', { name: '설정' })
    expect(icon).not.toHaveAttribute('aria-hidden')
  })

  it('lets an explicit aria-hidden override the accessible-label default', () => {
    render(
      <Icon aria-label="설정" aria-hidden="true">
        <svg viewBox="0 0 24 24" />
      </Icon>,
    )
    expect(screen.queryByRole('img', { name: '설정' })).not.toBeInTheDocument()
  })

  // width/height 강제: 소비자의 svg가 이미 width/height 속성을 갖고 있어도 CSS 클래스
  // 쪽 규칙이 이겨야 한다(Slot의 mergeProps는 prop으로 넘기면 자식 값이 이기므로
  // width/height를 prop이 아니라 CSS로 강제한 이유의 회귀 테스트).
  it('overrides an svg that already declares its own width/height attributes', () => {
    render(
      <Icon size="sm" data-testid="icon">
        <svg viewBox="0 0 24 24" width="999" height="999" />
      </Icon>,
    )
    const icon = screen.getByTestId('icon')
    expect(icon).toHaveAttribute('width', '999')
    expect(getComputedStyle(icon).width).toBe('var(--uikit-icon-size-sm)')
  })

  // fill 존중: 저자가 명시적으로 fill="none"을 쓴 stroke 기반 아이콘은 그대로 둔다.
  it('does not force currentColor onto an svg that already declares fill', () => {
    render(
      <Icon data-testid="icon">
        <svg viewBox="0 0 24 24" fill="none" />
      </Icon>,
    )
    expect(screen.getByTestId('icon')).toHaveAttribute('fill', 'none')
  })

  it('forwards ref to the cloned svg element', () => {
    const ref = createRef<SVGSVGElement>()
    render(
      <Icon ref={ref}>
        <svg viewBox="0 0 24 24" />
      </Icon>,
    )
    expect(ref.current).toBeInstanceOf(SVGSVGElement)
  })

  it('merges className after its own classes', () => {
    render(
      <Icon className="extra" data-testid="icon">
        <svg viewBox="0 0 24 24" />
      </Icon>,
    )
    expect(screen.getByTestId('icon').getAttribute('class')).toMatch(/\bextra$/)
  })
})
