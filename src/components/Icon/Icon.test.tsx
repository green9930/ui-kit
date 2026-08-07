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

  // Fix 1 I4 (라운드 2 정정) — 이전 버전은 fill="none" 속성이 그대로 남아 있는지만
  // 확인했는데, Icon은 속성을 건드리지 않으므로 그 assert는 CSS 규칙이 있든 없든
  // 항상 통과해 실제 메커니즘(.icon:where(:not([fill])) { fill: currentColor })을
  // 검증하지 못했다.
  //
  // 라운드 1에서는 "jsdom이 presentation attribute를 반영하지 않아 구분이
  // 불가능하다"고 판단해 Element.matches()로 우회했는데, 그 판단이 틀렸다 —
  // 재현이 실패했던 이유는 부모에 뚜렷한 color를 얹지 않아 currentColor가 두
  // 경우 모두 기본값(검정)으로 우연히 같아 보였을 뿐이다. 부모에 rgb(1, 2, 3)을
  // 얹으면 실제로 구분된다: 가드가 있는 svg는 자기 fill="none"이 그대로 남아
  // SVG 초기값(rgb(0, 0, 0))으로 떨어지고, 가드가 없는 svg만 currentColor를
  // 물려받아 rgb(1, 2, 3)이 된다. getComputedStyle이 세 상태(현재 가드/가드
  // 제거/규칙 삭제)를 전부 다르게 구분해낸다는 것도 확인했다 — matches()는
  // 이 라이브러리의 CSS가 아니라 jsdom의 셀렉터 엔진만 검증해 .icon도
  // fill:currentColor도 전혀 참조하지 않으므로(규칙을 통째로 지워도 계속
  // 통과한다) 삭제한다.
  it('does not target an svg that already declares fill with the currentColor rule', () => {
    render(
      <div style={{ color: 'rgb(1, 2, 3)' }}>
        <Icon data-testid="icon">
          <svg viewBox="0 0 24 24" fill="none" />
        </Icon>
      </div>,
    )
    const icon = screen.getByTestId('icon')
    expect(icon).toHaveAttribute('fill', 'none')
    // 규칙이 이 엘리먼트에는 걸리지 않아, 부모의 뚜렷한 색을 물려받지 못하고
    // SVG 초기값으로 떨어진다.
    expect(getComputedStyle(icon).fill).toBe('rgb(0, 0, 0)')
  })

  // no-fill 쪽은 실제로 currentColor가 상속된 색으로 해석되는지 확인한다.
  // 기본값(검정)과 우연히 같은 값이 나오는 걸 피하려고 부모에 뚜렷한 color를
  // 얹어 그 색이 그대로 흘러들어오는지 확인한다 — has-fill 쪽과 정확히 같은
  // 부모 색을 써야 두 테스트가 서로 대조군이 된다.
  it('targets an svg with no fill attribute and resolves currentColor to the inherited color', () => {
    render(
      <div style={{ color: 'rgb(1, 2, 3)' }}>
        <Icon data-testid="icon">
          <svg viewBox="0 0 24 24" />
        </Icon>
      </div>,
    )
    const icon = screen.getByTestId('icon')
    expect(icon).not.toHaveAttribute('fill')
    expect(getComputedStyle(icon).fill).toBe('rgb(1, 2, 3)')
  })

  // Fix 1 M8 — Icon이 Slot으로 클론할 때 자식이 이미 가진 자식 노드(중첩 <path> 등)와
  // 다른 프리젠테이션 속성이 그대로 살아남는지는 지금까지 어느 테스트도 확인하지
  // 않았다.
  it("preserves the child svg's own nested children and other attributes through the clone", () => {
    render(
      <Icon data-testid="icon">
        <svg viewBox="0 0 24 24" data-foo="bar">
          <path data-testid="inner-path" d="M0 0h24v24H0z" />
        </svg>
      </Icon>,
    )
    expect(screen.getByTestId('icon')).toHaveAttribute('data-foo', 'bar')
    expect(screen.getByTestId('inner-path')).toBeInTheDocument()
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
