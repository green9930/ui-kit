import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tag } from './Tag'
import '../../styles/tokens.css'

describe('Tag', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders its children in a span', () => {
    render(<Tag>React</Tag>)
    expect(screen.getByText('React')).toBeInTheDocument()
  })

  it('does not render a remove button when onRemove is omitted', () => {
    render(<Tag>React</Tag>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders a remove button only when onRemove is provided', () => {
    render(<Tag onRemove={() => {}}>React</Tag>)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('calls onRemove when the remove button is clicked', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Tag onRemove={onRemove}>React</Tag>)
    await user.click(screen.getByRole('button'))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('is keyboard-reachable and activatable via Enter', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<Tag onRemove={onRemove}>React</Tag>)
    const button = screen.getByRole('button')
    button.focus()
    expect(button).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('does not bubble the remove click into a click handler on the Tag root', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    const onTagClick = vi.fn()
    render(
      <Tag onRemove={onRemove} onClick={onTagClick}>
        React
      </Tag>,
    )
    await user.click(screen.getByRole('button'))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onTagClick).not.toHaveBeenCalled()
  })

  it('disables the remove button and marks the tag disabled when isDisabled is set', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(
      <Tag onRemove={onRemove} isDisabled>
        React
      </Tag>,
    )
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onRemove).not.toHaveBeenCalled()
  })

  it('marks the tag root with data-disabled when isDisabled is set', () => {
    render(<Tag isDisabled>React</Tag>)
    expect(screen.getByText('React').closest('[data-disabled]')).not.toBeNull()
  })

  it('defaults to subtle / md / primary', () => {
    render(<Tag>React</Tag>)
    const tag = screen.getByText('React').closest('[data-variant]')
    expect(tag).toHaveAttribute('data-variant', 'subtle')
    expect(tag).toHaveAttribute('data-size', 'md')
    expect(tag).toHaveAttribute('data-scheme', 'primary')
  })

  // jsdom의 cssstyle은 border-color에 한해 var() 참조를 받아들이지 않는다 —
  // Badge.test.tsx에서 실측으로 확인한 것과 같은 jsdom 한계다(background-color/color는
  // var()를 리터럴 텍스트로 보존하는데 border-color만 다르다). outline의
  // border-color는 getComputedStyle이 아니라 실제 주입된 CSSOM 규칙에서 선언값을
  // 직접 읽어 검증한다 — 이 엘리먼트를 겨냥하는 파싱된 규칙이 이 토큰을 선언한다는
  // 것까지는 증명하지만, 캐스케이드에서 실제로 이겼는지는 증명하지 못한다(Fix 1
  // 라운드 2 I3-b — Badge.test.tsx의 동일 주석 참고).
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

  // Fix 1 I3 — Badge.test.tsx의 동일한 매핑 테스트와 짝을 이룬다. Tag는 Badge.tsx를
  // import할 수 없어(Tier 1 규약) CSS를 독립적으로 다시 선언하므로, 매핑이 파일
  // 사이에서 갈리는 드리프트가 이 테스트 없이는 잡히지 않는다.
  it('reads the correct scheme slot for each variant (solid -> solid-*, subtle -> subtle-*, outline -> outline-*)', () => {
    // solid/subtle은 border-color를 선언하지 않는다 — Badge.test.tsx와 같은 이유로
    // 여기 넣지 않는다(Fix 1 라운드 2 I3-a): var()가 있는 border-color는 어차피
    // rgba(0, 0, 0, 0)으로 무너지므로 넣어도 아무것도 증명하지 못하는 눈속임
    // 체크가 된다.
    const cases = [
      {
        variant: 'solid' as const,
        backgroundColor: 'var(--uikit-scheme-solid-bg)',
        color: 'var(--uikit-scheme-solid-fg)',
      },
      {
        variant: 'subtle' as const,
        backgroundColor: 'var(--uikit-scheme-subtle-bg)',
        color: 'var(--uikit-scheme-subtle-fg)',
      },
      {
        variant: 'outline' as const,
        backgroundColor: 'rgba(0, 0, 0, 0)',
        color: 'var(--uikit-scheme-outline-fg)',
      },
    ]

    const { rerender } = render(<Tag variant={cases[0].variant}>매핑</Tag>)
    let tagClassName = ''
    for (const { variant, backgroundColor, color } of cases) {
      rerender(<Tag variant={variant}>매핑</Tag>)
      const tag = screen.getByText('매핑').closest('[data-variant]') as HTMLElement
      tagClassName = tag.className
      const computed = getComputedStyle(tag)
      expect(computed.backgroundColor).toBe(backgroundColor)
      expect(computed.color).toBe(color)
    }

    expect(
      findRuleDeclaration(`.${tagClassName}:where([data-variant='outline'])`, 'border-color'),
    ).toBe('var(--uikit-scheme-outline-border)')
  })

  // Fix 1 I1 회귀, 정정판(라운드 2 I1-c) — 라운드 1 버전은 제목이 "matching Badge"를
  // 주장하면서도 Badge를 렌더하지 않았다. 또한 padding-inline: var(...)는 jsdom에서
  // longhand(paddingInlineStart/End)로 분해되지 않아(둘 다 '0'을 반환) 그
  // 비교("Start === End")는 실제로는 "'0' === '0'"을 비교하고 있었다 — 그래도 이전
  // CSS(트레일링을 항상 줄이던 버전)에서는 longhand를 직접 선언해 실제로 달랐으므로
  // I1 회귀 자체는 여전히 정확히 잡아냈지만, 의도와 다른 이유로 통과하고 있었다.
  // 이제 shorthand(paddingInline)가 실제로 보존하는 리터럴 var() 텍스트를 Badge.md의
  // 토큰(--uikit-space-2, Badge.module.css 참고)과 직접 비교한다.
  it('uses the same padding-inline token as Badge.md when onRemove is omitted (no data-removable)', () => {
    render(<Tag size="md">React</Tag>)
    const tag = screen.getByText('React').closest('[data-size]') as HTMLElement
    expect(tag).not.toHaveAttribute('data-removable')
    expect(getComputedStyle(tag).paddingInline).toBe('var(--uikit-space-2)')
  })

  it('marks data-removable and shrinks the trailing padding only when onRemove is provided', () => {
    render(
      <Tag size="md" onRemove={() => {}}>
        React
      </Tag>,
    )
    const tag = screen.getByText('React').closest('[data-size]') as HTMLElement
    expect(tag).toHaveAttribute('data-removable', 'true')
    // [data-removable] 규칙이 padding-inline-end만 별도 longhand로 다시 선언하므로
    // (Tag.module.css) 이 속성은 jsdom에서도 리터럴 값을 정확히 반영한다 — shorthand와
    // 달리 longhand 단독 선언은 그대로 저장된다(실측 확인).
    expect(getComputedStyle(tag).paddingInlineEnd).toBe('var(--uikit-space-1)')
  })

  // Fix 1 I2 — removeLabel이 없으면 영어 기본값으로 떨어지고, 있으면 그 값을
  // 그대로 쓴다(자동 계산을 건너뛴다). 이전 버전은 한국어 문자열이 하드코딩돼
  // 있어 소비자가 로컬라이즈할 방법이 전혀 없었다.
  it('defaults the remove button label to an overridable English string', () => {
    render(<Tag onRemove={() => {}}>React</Tag>)
    expect(screen.getByRole('button', { name: 'Remove React' })).toBeInTheDocument()
  })

  it('falls back to a generic English label when children is not a plain string', () => {
    render(
      <Tag onRemove={() => {}}>
        <span>React</span>
      </Tag>,
    )
    expect(screen.getByRole('button', { name: 'Remove tag' })).toBeInTheDocument()
  })

  it('lets removeLabel override the computed accessible name entirely', () => {
    render(
      <Tag onRemove={() => {}} removeLabel="React 태그 제거">
        React
      </Tag>,
    )
    expect(screen.getByRole('button', { name: 'React 태그 제거' })).toBeInTheDocument()
  })

  // Fix 1 M8 — jsdom에는 포인터 상태가 없어 :hover/:focus-visible을 getComputedStyle로
  // 검증할 수 없다. 대신 실제로 주입된 CSSOM에서 해당 규칙을 찾아 선언을 확인한다
  // (소스 텍스트 정규식이 아니라 파싱된 규칙이라 테스트 극장이 아니다).
  function findCssRule(className: string, pseudoFragment: string): CSSStyleRule | undefined {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      for (const rule of Array.from(rules)) {
        if (
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes(className) &&
          rule.selectorText.includes(pseudoFragment)
        ) {
          return rule
        }
      }
    }
    return undefined
  }

  it('defines a hover background-color rule on the remove button', () => {
    render(<Tag onRemove={() => {}}>React</Tag>)
    const button = screen.getByRole('button')
    const rule = findCssRule(button.className, ':hover')
    expect(rule).toBeDefined()
    expect(rule?.style.backgroundColor).toMatch(/color-mix/)
  })

  it('defines a focus-visible outline rule on the remove button', () => {
    render(<Tag onRemove={() => {}}>React</Tag>)
    const button = screen.getByRole('button')
    const rule = findCssRule(button.className, ':focus-visible')
    expect(rule).toBeDefined()
    expect(rule?.style.outline).toContain('var(--uikit-scheme-focus-ring)')
    expect(rule?.style.outlineOffset).toBe('2px')
  })

  it('marks isRound with a data attribute and applies full radius', () => {
    render(<Tag isRound>React</Tag>)
    const tag = screen.getByText('React').closest('[data-round]') as HTMLElement
    expect(tag).toHaveAttribute('data-round', 'true')
    expect(getComputedStyle(tag).borderRadius).toBe('var(--uikit-radius-full)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Tag className="consumer-override">React</Tag>)
    const tag = screen.getByText('React').closest('.consumer-override') as HTMLElement
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(tag).height).toBe('999px')
  })

  it('forwards ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Tag ref={ref}>React</Tag>)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })
})
