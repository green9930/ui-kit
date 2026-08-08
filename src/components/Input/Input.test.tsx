import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from './Input'
import '../../styles/tokens.css'

describe('Input', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // Button과 동일한 회귀 테스트. wrapper(.group)에 붙는 `data-variant`/`data-size` 규칙이
  // `:where()` 없이 컴파운드 attribute selector로 남으면 (0,2,0)이 되어 소비자의 단일
  // class((0,1,0))가 항상 진다.
  it('lets a consumer class win over the internal variant/size rules (Layer 2 — className override)', () => {
    render(<Input className="consumer-override" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(group.className).toMatch(/consumer-override/)

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        background-color: rgb(255, 0, 0);
        border-radius: 999px;
      }
    `
    document.head.appendChild(consumerStyle)

    const computed = getComputedStyle(group)
    expect(computed.backgroundColor).toBe('rgb(255, 0, 0)')
    expect(computed.borderRadius).toBe('999px')
  })

  it('defaults to outline / md', () => {
    render(<Input />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(group).toHaveAttribute('data-variant', 'outline')
    expect(group).toHaveAttribute('data-size', 'md')
  })

  it('reflects variant and size in data attributes', () => {
    render(<Input variant="filled" size="lg" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(group).toHaveAttribute('data-variant', 'filled')
    expect(group).toHaveAttribute('data-size', 'lg')
  })

  it('forwards ref to the native input element, not the wrapper', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Input ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current).toBe(screen.getByRole('textbox'))
  })

  it('lets the consumer call .focus() through the forwarded ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Input ref={ref} />)
    ref.current?.focus()
    expect(ref.current).toBe(document.activeElement)
  })

  it('maps isInvalid to aria-invalid on the native input and a data attribute on the wrapper', () => {
    render(<Input isInvalid />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.parentElement).toHaveAttribute('data-invalid', 'true')
  })

  it('maps isDisabled to the native disabled attribute', () => {
    render(<Input isDisabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it('maps isReadOnly to the native readOnly attribute and a data attribute on the wrapper', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('readonly')
    expect(input.parentElement).toHaveAttribute('data-read-only', 'true')
  })

  it('marks fullWidth with a data attribute on the wrapper', () => {
    render(<Input fullWidth />)
    expect(screen.getByRole('textbox').parentElement).toHaveAttribute('data-full-width', 'true')
  })

  it('renders startSlot and endSlot around the input', () => {
    render(<Input startSlot={<span>$</span>} endSlot={<span>USD</span>} />)
    expect(screen.getByText('$')).toBeInTheDocument()
    expect(screen.getByText('USD')).toBeInTheDocument()
  })

  it('merges className after its own classes on the wrapper', () => {
    render(<Input className="extra" />)
    expect((screen.getByRole('textbox').parentElement as HTMLElement).className).toMatch(/\bextra$/)
  })

  it('spreads native props onto the input', () => {
    render(<Input placeholder="이메일" data-testid="email" />)
    const input = screen.getByTestId('email')
    expect(input).toHaveAttribute('placeholder', '이메일')
  })

  it('calls onChange while typing', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Input onChange={onChange} />)
    await user.type(screen.getByRole('textbox'), 'a')
    expect(onChange).toHaveBeenCalled()
  })

  // className은 wrapper에, style은 rest를 타고 안쪽 input에 붙던 회귀. fullWidth가 켜진
  // .group은 여전히 width:100%라 <Input fullWidth style={{ maxWidth: 400 }} />가 아무
  // 효과도 내지 못했다.
  it('applies style to the same element as className', () => {
    render(<Input className="consumer-styled" style={{ maxWidth: '400px' }} fullWidth />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    expect(group.className).toMatch(/consumer-styled/)
    expect(group.style.maxWidth).toBe('400px')
    expect(input.style.maxWidth).toBe('')
  })

  // 스펙 §4-2: 네이티브 disabled/readOnly를 Omit하지 않는다. react-hook-form이나
  // Formik의 필드 props를 그대로 펼치는 <Input {...fieldProps} />가 컴파일돼야 하고,
  // 같은 폼의 Checkbox/Radio/Switch/Button과 이름이 갈리지 않아야 한다.
  it('accepts the native disabled prop as well as isDisabled', () => {
    const { rerender } = render(<Input disabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()

    rerender(<Input isDisabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it('accepts the native readOnly prop as well as isReadOnly', () => {
    const { rerender } = render(<Input readOnly />)
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly')

    rerender(<Input isReadOnly />)
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly')
  })

  // 충돌 시 우선순위: isDisabled ?? disabled. 명시적으로 이 라이브러리의 이름을 고른
  // 쪽이 이긴다 — isDisabled={false}는 "빠뜨림"이 아니라 "활성으로 지정"이다.
  it('lets isDisabled/isReadOnly override the native props when both are given', () => {
    const { rerender } = render(<Input disabled isDisabled={false} />)
    expect(screen.getByRole('textbox')).not.toBeDisabled()
    expect(screen.getByRole('textbox').parentElement).not.toHaveAttribute('data-disabled')

    rerender(<Input readOnly isReadOnly={false} />)
    expect(screen.getByRole('textbox')).not.toHaveAttribute('readonly')
    expect(screen.getByRole('textbox').parentElement).not.toHaveAttribute('data-read-only')
  })

  // 스펙 §2 회귀 테스트. jsdom에는 포인터/키보드 포커스 히스토리가 없어
  // :focus-visible을 getComputedStyle로 검증할 수 없다(Tag.test.tsx의 findCssRule과
  // 동일한 근거) — 대신 실제로 주입된 CSSOM에서 규칙을 찾아 선언된 속성을 확인한다.
  // outline을 쓰던 이전 버전에서는 이 테스트가 outline은 비어 있지 않고
  // border-color/box-shadow는 비어 있는 상태로 실패한다(직접 되돌려 확인).
  function findCssRule(className: string, fragments: string[]): CSSStyleRule | undefined {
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
          fragments.every((fragment) => rule.selectorText.includes(fragment))
        ) {
          return rule
        }
      }
    }
    return undefined
  }

  it('draws the focus ring with border-color + box-shadow instead of outline, so the control height cannot shift', () => {
    render(<Input />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, [':focus-visible'])

    expect(rule).toBeDefined()
    // outline은 완전히 비어 있어야 한다 — box-shadow는 레이아웃을 차지하지 않으므로
    // 이 속성을 쓰는 한 높이(--uikit-control-height-*)가 흔들릴 수 없다.
    expect(rule?.style.outline).toBe('')
    expect(rule?.style.borderWidth).toBe('')
    expect(rule?.style.borderColor).toContain('var(--uikit-color-focus-ring)')
    expect(rule?.style.boxShadow).toContain('color-mix')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-focus-ring)')
  })

  // isInvalid + focus 조합. outline-color만 덮어쓰던 이전 규칙은 outline이 사라지며
  // 대상을 잃었으므로, danger 링이 실제로 보이는지 border-color/box-shadow로 확인한다.
  it('shows the danger ring, not the default focus ring, when invalid and focused at the same time', () => {
    render(<Input isInvalid />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['data-invalid', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.outlineColor).toBe('')
    expect(rule?.style.borderColor).toContain('var(--uikit-color-danger-ring)')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-danger-ring)')
  })

  // 스펙 §1-2 회귀 테스트. Button과 동일한 사다리(md/lg가 --uikit-space-3로 같다).
  it.each([
    ['sm', 'var(--uikit-space-2)'],
    ['md', 'var(--uikit-space-3)'],
    ['lg', 'var(--uikit-space-3)'],
  ] as const)('uses %s inline padding from the shared ladder', (size, expected) => {
    render(<Input size={size} />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(getComputedStyle(group).paddingInline).toBe(expected)
  })
})
