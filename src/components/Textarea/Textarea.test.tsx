import { createRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Textarea } from './Textarea'
import { findCssRule } from '../../../test-utils/findCssRule'
import '../../styles/tokens.css'

describe('Textarea', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal variant/size rules (Layer 2 — className override)', () => {
    render(<Textarea className="consumer-override" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement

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
    render(<Textarea />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(group).toHaveAttribute('data-variant', 'outline')
    expect(group).toHaveAttribute('data-size', 'md')
  })

  it('forwards ref to the native textarea element, not the wrapper', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<Textarea ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
    expect(ref.current).toBe(screen.getByRole('textbox'))
  })

  it('maps isInvalid / isDisabled / isReadOnly the same way Input does', () => {
    render(<Textarea isInvalid isDisabled={false} isReadOnly={false} />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea.parentElement).toHaveAttribute('data-invalid', 'true')
  })

  // 리뷰 라운드 1 I2 회귀 테스트. Input.test.tsx와 동일한 근거.
  it('derives the visual invalid state from a bare aria-invalid prop, not just isInvalid (I2)', () => {
    render(<Textarea aria-invalid="true" />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea.parentElement).toHaveAttribute('data-invalid', 'true')
  })

  it('does not treat aria-invalid="grammar"/"spelling" as the danger state, but preserves the value', () => {
    render(<Textarea aria-invalid="spelling" />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('aria-invalid', 'spelling')
    expect(textarea.parentElement).not.toHaveAttribute('data-invalid')
  })

  it('maps isDisabled to the native disabled attribute', () => {
    render(<Textarea isDisabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it('maps isReadOnly to the native readOnly attribute and a data attribute on the wrapper', () => {
    render(<Textarea isReadOnly defaultValue="고정값" />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('readonly')
    expect(textarea.parentElement).toHaveAttribute('data-read-only', 'true')
  })

  it('marks fullWidth with a data attribute on the wrapper', () => {
    render(<Textarea fullWidth />)
    expect(screen.getByRole('textbox').parentElement).toHaveAttribute('data-full-width', 'true')
  })

  it('passes rows through to the native textarea', () => {
    render(<Textarea rows={6} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '6')
  })

  it('applies the resize prop as a data attribute the CSS reads', () => {
    render(<Textarea resize="both" />)
    expect(screen.getByRole('textbox')).toHaveAttribute('data-resize', 'both')
  })

  // autoResize가 켜지면 사용자가 준 resize 값과 무관하게 항상 none으로 강제된다 —
  // 드래그 핸들과 JS 높이 계산이 같은 height를 놓고 싸우는 것을 막기 위한 규칙.
  it('forces resize to none when autoResize is on, even if resize is set explicitly', () => {
    render(<Textarea autoResize resize="both" />)
    expect(screen.getByRole('textbox')).toHaveAttribute('data-resize', 'none')
  })

  it('grows height on input when autoResize is on', async () => {
    const user = userEvent.setup()
    render(<Textarea autoResize />)
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement

    // jsdom은 실제 레이아웃을 하지 않아 scrollHeight가 항상 0이다. 늘어난 스타일이
    // 실제로 다시 계산되어 적용되는지(호출 여부)를 검증하되, 최종 px 값 자체를
    // 단정하지는 않는다 — 그건 jsdom이 줄 수 없는 값이다.
    const scrollHeightSpy = vi
      .spyOn(textarea, 'scrollHeight', 'get')
      .mockReturnValue(120)

    await user.type(textarea, '여러 줄로 늘어나는 내용')

    expect(textarea.style.height).toBe('120px')
    scrollHeightSpy.mockRestore()
  })

  it('does not touch inline height when autoResize is off', async () => {
    const user = userEvent.setup()
    render(<Textarea />)
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
    await user.type(textarea, '내용')
    expect(textarea.style.height).toBe('')
  })

  // 제어 경로: value가 리렌더로 바뀔 때도(타이핑이 아니라 부모가 value를 갱신하는
  // 경우) 높이가 재계산돼야 한다. 위 테스트는 onInput(비제어 타이핑) 경로만 덮는다.
  it('grows height on a controlled value change when autoResize is on', () => {
    const scrollHeightSpy = vi
      .spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get')
      .mockReturnValue(200)

    function Controlled() {
      const [value, setValue] = useState('한 줄')
      return (
        <>
          <Textarea autoResize value={value} onChange={(e) => setValue(e.target.value)} />
          <button onClick={() => setValue('여러 줄\n로 늘어난\n내용')}>확장</button>
        </>
      )
    }

    render(<Controlled />)
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
    fireEvent.click(screen.getByRole('button', { name: '확장' }))

    expect(textarea.style.height).toBe('200px')
    scrollHeightSpy.mockRestore()
  })

  // M1 회귀 테스트. autoResize가 꺼지면 이전에 박아둔 인라인 height를 지워야
  // CSS(rows/resize)가 다시 통제권을 가진다.
  it('clears the pinned inline height when autoResize turns off', () => {
    const scrollHeightSpy = vi
      .spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get')
      .mockReturnValue(150)

    function Toggle() {
      const [auto, setAuto] = useState(true)
      return (
        <>
          <Textarea autoResize={auto} defaultValue="내용" />
          <button onClick={() => setAuto(false)}>고정폭으로</button>
        </>
      )
    }
    render(<Toggle />)
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement
    expect(textarea.style.height).toBe('150px')

    fireEvent.click(screen.getByRole('button', { name: '고정폭으로' }))

    expect(textarea.style.height).toBe('')
    scrollHeightSpy.mockRestore()
  })

  it('spreads native props onto the textarea', () => {
    render(<Textarea placeholder="자세히 설명해주세요" data-testid="detail" />)
    expect(screen.getByTestId('detail')).toHaveAttribute('placeholder', '자세히 설명해주세요')
  })

  // I4 회귀 테스트. Checkbox.test.tsx의 동일한 테스트와 같은 근거 — ref로 전달되는
  // 콜백이 매 렌더 새 클로저면 React가 detach(null) → reattach(node)로 재호출한다.
  it('does not re-invoke the consumer ref callback on an unrelated parent re-render', () => {
    const calls: Array<HTMLTextAreaElement | null> = []
    const refCallback = (node: HTMLTextAreaElement | null) => {
      calls.push(node)
    }

    function Harness() {
      const [, setTick] = useState(0)
      return (
        <>
          <Textarea ref={refCallback} />
          <button onClick={() => setTick((tick) => tick + 1)}>rerender</button>
        </>
      )
    }

    render(<Harness />)
    expect(calls.length).toBe(1)

    fireEvent.click(screen.getByRole('button', { name: 'rerender' }))

    expect(calls.length).toBe(1)
  })

  // Input과 같은 회귀. 덤으로 여기서는 style이 안쪽 textarea로 가면 autoResize가 쓰는
  // 인라인 height와 같은 엘리먼트에서 충돌하기까지 한다.
  it('applies style to the same element as className', () => {
    render(<Textarea className="consumer-styled" style={{ maxWidth: '400px' }} fullWidth />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    expect(group.className).toMatch(/consumer-styled/)
    expect(group.style.maxWidth).toBe('400px')
    expect(textarea.style.maxWidth).toBe('')
  })

  // Input과 같은 계약(스펙 §4-2) — 네이티브 disabled/readOnly를 Omit하지 않는다.
  it('accepts the native disabled prop as well as isDisabled', () => {
    const { rerender } = render(<Textarea disabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()

    rerender(<Textarea isDisabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  it('accepts the native readOnly prop as well as isReadOnly', () => {
    const { rerender } = render(<Textarea readOnly />)
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly')

    rerender(<Textarea isReadOnly />)
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly')
  })

  // 충돌 시 우선순위: isDisabled ?? disabled.
  it('lets isDisabled/isReadOnly override the native props when both are given', () => {
    const { rerender } = render(<Textarea disabled isDisabled={false} />)
    expect(screen.getByRole('textbox')).not.toBeDisabled()
    expect(screen.getByRole('textbox').parentElement).not.toHaveAttribute('data-disabled')

    rerender(<Textarea readOnly isReadOnly={false} />)
    expect(screen.getByRole('textbox')).not.toHaveAttribute('readonly')
    expect(screen.getByRole('textbox').parentElement).not.toHaveAttribute('data-read-only')
  })

  // 스펙 §2 회귀 테스트. Input.test.tsx와 동일한 근거 — jsdom에는 :focus-visible을
  // getComputedStyle로 검증할 방법이 없어 주입된 CSSOM 규칙을 직접 찾는다. 이 두
  // 테스트는 "규칙이 무엇을 선언하는가"만 증명한다 — 아래 "actually wins the
  // cascade" 테스트가 "이기는가"를 증명한다(리뷰 라운드 1 C1/I1, Input.test.tsx와
  // 동일한 근거).
  it('declares border-*-color + box-shadow, not a border-width change, on the focus rule so the control height cannot shift', () => {
    render(<Textarea />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, [':focus-visible'])

    expect(rule).toBeDefined()
    // Input.test.tsx와 동일 — 두께를 건드리지 않는다는 사실만이 min-height 안정성의
    // 근거다. box-shadow도 outline도 레이아웃을 차지하지 않는다.
    expect(rule?.style.borderWidth).toBe('')
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-focus-ring)')
    expect(rule?.style.boxShadow).toContain('color-mix')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-focus-ring)')
  })

  it('declares the danger ring, not the default focus ring, when invalid and focused at the same time', () => {
    render(<Textarea isInvalid />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['data-invalid', ':focus-visible'])

    expect(rule).toBeDefined()
    // 색만 갈아끼우는 규칙이다 — 투명 아웃라인은 위 focus 규칙에서 상속된다.
    expect(rule?.style.outlineStyle).toBe('')
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-danger-ring)')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-danger-ring)')
  })

  // 읽기 전용 + 포커스, 테두리 색 규칙. Input.test.tsx와 동일한 근거(스펙 §2
  // "읽기 전용일 때의 포커스", 2026-08-10 결정 + 리뷰 라운드 2 C1 정정 + 리뷰
  // 라운드 3 C3 정정) — 이 규칙은 invalid하지 않을 때만 매칭되고 border-*-color만
  // fg-muted로 선언한다. box-shadow(링)는 invalid 여부와 무관하게 항상 켜져야 해서
  // 더 이상 이 규칙에서 선언하지 않는다(아래 별도 규칙). fragments의 ':not('은
  // 바로 아래 "invalid 여부와 무관한 링" 규칙과 구분하는 고유 부분 문자열이다.
  it('declares only the border color (fg-muted), not the ring, on the read-only+valid focus rule', () => {
    render(<Textarea isReadOnly defaultValue="고정값" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['[data-read-only]:not(', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-fg-muted)')
    expect(rule?.style.boxShadow).toBe('')
  })

  // 리뷰 라운드 3 C3 회귀 테스트. 라운드 2는 read-only+invalid 전용 규칙으로
  // box-shadow: none을 선언했는데, danger-border와 danger-ring이 같은 값이라
  // (semantic.css) 읽기 전용 + invalid + 포커스에 시각적 변화가 전혀 남지 않았다
  // (spec 정정 커밋 b19134b). 지금은 invalid 여부와 무관하게 항상 매칭되는 별도
  // 규칙이 링을 fg-muted로 바꾼다 — border-color는 선언하지 않아 danger 테두리를
  // 건드리지 않는다. fragments의 '[data-read-only]:has('는 위 :not( 규칙과 겹치지
  // 않는 고유 부분 문자열이다.
  it('declares an fg-muted ring (not none) on the read-only focus rule regardless of invalid', () => {
    render(<Textarea isReadOnly defaultValue="고정값" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['[data-read-only]:has(', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.borderTopColor).toBe('')
    expect(rule?.style.boxShadow).toContain('color-mix')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-fg-muted)')
  })

  // 리뷰 라운드 1 C1/I1 회귀 테스트. Input.test.tsx와 동일한 근거·기법 —
  // getComputedStyle 캐시를 attribute mutation으로 강제 무효화한 뒤(Switch.test.tsx
  // 참고) 실제로 이긴 border-top-color 값을 읽는다.
  it('actually wins the cascade over the variant border-color when focused (not just declares it)', () => {
    render(<Textarea />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    textarea.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).borderTopColor).toBe('var(--uikit-color-focus-ring)')
  })

  it('actually wins the cascade with the danger ring color when invalid and focused (not just declares it)', () => {
    render(<Textarea isInvalid />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    textarea.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).borderTopColor).toBe('var(--uikit-color-danger-ring)')
  })

  // read-only+focus(valid)가 기본 focus 링을 실제로 이기는지 확인한다. 테두리
  // 색은 fg-muted, 링(box-shadow)도 fg-muted다(리뷰 라운드 3 C3 — 링을 없애는
  // 대신 회색으로 바꾼다). Input.test.tsx와 동일한 근거 — 규칙을 focus 규칙보다
  // 앞에 두면 소스 순서가 뒤집혀 이 테스트가 실패한다(직접 순서를 바꿔 확인했다 —
  // 리포트 참고).
  it('actually wins the cascade over the default focus ring when read-only and focused (not just declares it)', () => {
    render(<Textarea isReadOnly defaultValue="고정값" />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    textarea.focus()
    group.setAttribute('data-force-recompute', '')

    const computed = getComputedStyle(group)
    expect(computed.borderTopColor).toBe('var(--uikit-color-fg-muted)')
    expect(computed.boxShadow).toContain('var(--uikit-color-fg-muted)')
  })

  // 리뷰 라운드 2 I1 회귀 테스트. Input.test.tsx와 동일한 근거 — 위 "declares"
  // 테스트는 값이 실제로 달라지는지는 증명하지 못한다. 포커스 이전 값도 실제
  // 토큰 문자열로 읽히려면 outline variant의 border-color가 longhand여야 한다
  // (위 변경 참고) — 그래야 "fg-muted ≠ border-strong"이라는 진짜 비교가 된다.
  //
  // **리뷰 라운드 3 캐비어트.** `not.toBe(unfocused)` 한 줄만으로는 C1을 못
  // 잡는다 — shorthand 미변환 상태에서도 unfocused 쪽이 jsdom 초기값
  // 'rgb(0, 0, 0)'으로 읽혀 focused 쪽 실제 토큰과는 어차피 문자열이 달라 이
  // 부등식은 통과했을 것이다. C1을 실제로 잡는 것은 이 부등식을 감싸는 구체값
  // 단언들이다 — 나중에 지우지 말 것.
  it('actually differs in border color between unfocused and focused when read-only and valid', () => {
    render(<Textarea isReadOnly defaultValue="고정값" />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    group.setAttribute('data-force-recompute', '')
    const unfocused = getComputedStyle(group).borderTopColor
    expect(unfocused).toBe('var(--uikit-color-border-strong)')

    textarea.focus()
    group.setAttribute('data-force-recompute', 'again')
    const focused = getComputedStyle(group).borderTopColor
    expect(focused).toBe('var(--uikit-color-fg-muted)')

    expect(focused).not.toBe(unfocused)
  })

  // 리뷰 라운드 3 C3 회귀 테스트. 라운드 2는 read-only가 invalid+focus에서
  // box-shadow만 없앴는데, danger-border와 danger-ring이 같은 값이라 그 상태는
  // 포커스 전후로 아무것도 안 바뀌었다(spec 정정 커밋 b19134b). 지금은 danger
  // 테두리는 그대로 두고 링을 fg-muted로 켠다 — border-color 문자열은
  // danger-border → danger-ring으로 바뀌지만 두 토큰이 같은 값이라(I2로 이제
  // unfocused 쪽도 longhand로 읽을 수 있어 이 사실을 여기서 확인할 수 있다)
  // 실제로는 아무 것도 안 바뀐다.
  //
  // **리뷰 라운드 4 캐비어트(I4).** Input.test.tsx의 형제 테스트와 동일한 경고 —
  // 아래 마지막 줄의 `not.toBe(unfocusedShadow)`가 이 비교의 핵심이 아니다. C3
  // 결함을 다시 넣고 구체값 단언만 지워보면 이 부등식은 여전히 통과한다
  // (unfocusedShadow는 `''`, focusedShadow는 `'none'`이라 문자열로는 그냥
  // 다르기 때문이다 — 리뷰가 직접 재현해 확인). C3를 실제로 잡는 것은 그 앞의
  // 구체값 단언들이고, 부등식은 그 결과를 요약해 보여주는 문서일 뿐이다. 지우지
  // 말 것.
  it('actually differs between unfocused and focused when read-only and invalid (regression for C3)', () => {
    render(<Textarea isReadOnly isInvalid defaultValue="고정값" />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    group.setAttribute('data-force-recompute', '')
    const unfocusedBorder = getComputedStyle(group).borderTopColor
    const unfocusedShadow = getComputedStyle(group).boxShadow
    expect(unfocusedBorder).toBe('var(--uikit-color-danger-border)')
    // jsdom은 box-shadow가 선언되지 않은 쉬는 상태에서 초기값을 'none'이 아니라
    // 빈 문자열로 돌려준다.
    expect(unfocusedShadow).toBe('')

    textarea.focus()
    group.setAttribute('data-force-recompute', 'again')
    const focusedBorder = getComputedStyle(group).borderTopColor
    const focusedShadow = getComputedStyle(group).boxShadow
    expect(focusedBorder).toBe('var(--uikit-color-danger-ring)')
    expect(focusedShadow).toContain('var(--uikit-color-fg-muted)')

    expect(focusedShadow).not.toBe(unfocusedShadow)
  })

  /*
   * 최종 리뷰 C1 회귀 테스트 — Input.test.tsx와 동일한 근거. forced-colors 모드는
   * box-shadow를 none으로 강제하고 border-color를 시스템 색으로 덮으므로 두 겹이
   * 동시에 사라졌다(WCAG 2.4.7, Level A). jsdom이 그 모드를 흉내내지 못하므로,
   * 거기서 유일하게 살아남는 outline-style/-width가 실제 포커스된 엘리먼트에
   * 적용되는지를 캐스케이드 결과로 확인한다.
   */
  it('keeps a transparent outline while focused, so forced-colors mode still has a focus indicator', () => {
    render(<Textarea />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    textarea.focus()
    group.setAttribute('data-force-recompute', '')
    const computed = getComputedStyle(group)

    expect(computed.outlineStyle).toBe('solid')
    expect(computed.outlineWidth).toBe('var(--uikit-border-width-thick)')
    expect(computed.outlineColor).toBe('rgba(0, 0, 0, 0)')
    expect(computed.outlineOffset).toBe('var(--uikit-border-width-thin)')
  })

  it('does not draw that outline when the control is not focused', () => {
    render(<Textarea />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(getComputedStyle(group).outlineStyle).not.toBe('solid')
  })

  it('still has the transparent outline when invalid and focused, inheriting it from the focus rule', () => {
    render(<Textarea isInvalid />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    textarea.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).outlineStyle).toBe('solid')
  })

  // 읽기 전용일 때도 고대비 모드용 투명 아웃라인은 지우지 않는다 — Input.test.tsx와
  // 동일한 근거. read-only+focus 규칙은 outline을 다시 선언하지 않으므로 위 focus
  // 규칙에서 그대로 상속된다.
  it('still has the transparent outline when read-only and focused, inheriting it from the focus rule', () => {
    render(<Textarea isReadOnly defaultValue="고정값" />)
    const textarea = screen.getByRole('textbox')
    const group = textarea.parentElement as HTMLElement

    textarea.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).outlineStyle).toBe('solid')
  })

  // 스펙 §1-2 회귀 테스트. Input/Button과 동일한 사다리. 위아래 여백(padding-block)은
  // 이 변경의 대상이 아니므로 좌우(padding-inline)만 고정한다.
  it.each([
    ['sm', 'var(--uikit-space-2)'],
    ['md', 'var(--uikit-space-3)'],
    ['lg', 'var(--uikit-space-3)'],
  ] as const)('uses %s inline padding from the shared ladder', (size, expected) => {
    render(<Textarea size={size} />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(getComputedStyle(group).paddingInline).toBe(expected)
  })
})
