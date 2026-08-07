import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Badge } from './Badge'
import '../../styles/tokens.css'

describe('Badge', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders its children in a span', () => {
    render(<Badge>New</Badge>)
    expect(screen.getByText('New').tagName).toBe('SPAN')
  })

  it('defaults to subtle / md / primary', () => {
    render(<Badge>New</Badge>)
    const badge = screen.getByText('New')
    expect(badge).toHaveAttribute('data-variant', 'subtle')
    expect(badge).toHaveAttribute('data-size', 'md')
    expect(badge).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects variant, size, and colorScheme in data attributes', () => {
    render(
      <Badge variant="outline" size="lg" colorScheme="danger">
        위험
      </Badge>,
    )
    const badge = screen.getByText('위험')
    expect(badge).toHaveAttribute('data-variant', 'outline')
    expect(badge).toHaveAttribute('data-size', 'lg')
    expect(badge).toHaveAttribute('data-scheme', 'danger')
  })

  // jsdom의 cssstyle은 border-color에 한해 var() 참조를 받아들이지 않는다 —
  // (정의 여부와 무관하게) getComputedStyle(...).borderColor가 그 선언을
  // 통째로 무시하고 이전 캐스케이드/초기값으로 떨어진다는 걸 실측으로 확인했다
  // (background-color/color는 var()를 리터럴 텍스트로 그대로 보존하는데
  // border-color만 다르다 — 같은 "색" 타입 속성인데도 cssstyle 내부 구현이
  // 갈린다). 그래서 outline의 border-color만 getComputedStyle이 아니라 실제
  // 주입된 CSSOM 규칙에서 선언값을 직접 읽어 검증한다(source-text 정규식이
  // 아니라 파싱된 규칙이므로 테스트 극장이 아니다).
  function findRuleDeclaration(selectorText: string, property: string): string | undefined {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule && rule.selectorText === selectorText) {
          const value = rule.style.getPropertyValue(property)
          if (value) return value
        }
      }
    }
    return undefined
  }

  // Fix 1 I3 — plan.md의 "스킴 슬롯 매핑" 표가 못박은 유일한 계약이다. 이전
  // 버전은 data-variant/data-scheme 속성만 확인해, subtle이 실수로
  // --uikit-scheme-ghost-bg 같은 엉뚱한 슬롯을 읽어도 테스트가 초록불이었다.
  // 실제로 캐스케이드에서 이긴 background-color/color 값을 토큰 문자열로
  // 검증하고, outline의 border-color는 위 헬퍼로 별도 확인한다.
  it('reads the correct scheme slot for each variant (solid -> solid-*, subtle -> subtle-*, outline -> outline-*)', () => {
    const cases = [
      {
        variant: 'solid' as const,
        backgroundColor: 'var(--uikit-scheme-solid-bg)',
        color: 'var(--uikit-scheme-solid-fg)',
        borderColor: 'rgba(0, 0, 0, 0)',
      },
      {
        variant: 'subtle' as const,
        backgroundColor: 'var(--uikit-scheme-subtle-bg)',
        color: 'var(--uikit-scheme-subtle-fg)',
        borderColor: 'rgba(0, 0, 0, 0)',
      },
      {
        variant: 'outline' as const,
        backgroundColor: 'rgba(0, 0, 0, 0)',
        color: 'var(--uikit-scheme-outline-fg)',
        borderColor: undefined,
      },
    ]

    const { rerender } = render(<Badge variant={cases[0].variant}>매핑</Badge>)
    let badgeClassName = ''
    for (const { variant, backgroundColor, color, borderColor } of cases) {
      rerender(<Badge variant={variant}>매핑</Badge>)
      const badge = screen.getByText('매핑')
      badgeClassName = badge.className
      const computed = getComputedStyle(badge)
      expect(computed.backgroundColor).toBe(backgroundColor)
      expect(computed.color).toBe(color)
      if (borderColor !== undefined) {
        expect(computed.borderColor).toBe(borderColor)
      }
    }

    expect(
      findRuleDeclaration(`.${badgeClassName}:where([data-variant='outline'])`, 'border-color'),
    ).toBe('var(--uikit-scheme-outline-border)')
  })

  it('marks isRound with a data attribute and actually applies full radius', () => {
    render(<Badge isRound>New</Badge>)
    const badge = screen.getByText('New')
    expect(badge).toHaveAttribute('data-round', 'true')
    expect(getComputedStyle(badge).borderRadius).toBe('var(--uikit-radius-full)')
  })

  // Fix 1과 동일한 회귀 테스트 패턴 — .badge[data-size='md']처럼 컴파운드 selector로
  // 남으면 (0,2,0)이라 소비자의 단일 class가 항상 진다.
  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Badge className="consumer-override">New</Badge>)
    const badge = screen.getByText('New')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(badge).height).toBe('999px')
  })

  it('renders the child element when asChild is set', () => {
    render(
      <Badge asChild colorScheme="success">
        <a href="/status">활성</a>
      </Badge>,
    )
    const link = screen.getByRole('link', { name: '활성' })
    expect(link).toHaveAttribute('data-scheme', 'success')
  })

  it('forwards ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Badge ref={ref}>New</Badge>)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('merges className after its own classes', () => {
    render(<Badge className="extra">New</Badge>)
    expect(screen.getByText('New').className).toMatch(/\bextra$/)
  })
})
