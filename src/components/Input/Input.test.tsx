import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from './Input'
import { findCssRule } from '../../../test-utils/findCssRule'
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

  // 리뷰 라운드 1 I2 회귀 테스트. aria-invalid는 FormField나 react-hook-form 같은 폼
  // 라이브러리가 얹는 표준 DOM prop이라, Input 자신의 isInvalid가 전혀 없어도 이
  // 값 하나로 시각 상태(data-invalid, 빨간 테두리)까지 반영돼야 한다 — 아니면
  // aria-invalid="true"인데 눈으로는 유효해 보이는 상태가 된다.
  it('derives the visual invalid state from a bare aria-invalid prop, not just isInvalid (I2)', () => {
    render(<Input aria-invalid="true" />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.parentElement).toHaveAttribute('data-invalid', 'true')
  })

  // aria-invalid는 'grammar'/'spelling'도 유효한 값이다 — "잘못됨"을 뜻하지 않으므로
  // danger 표시를 켜면 안 되고, 소비자가 명시한 값 자체는 그대로 보존해야 한다.
  it('does not treat aria-invalid="grammar"/"spelling" as the danger state, but preserves the value', () => {
    render(<Input aria-invalid="grammar" />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('aria-invalid', 'grammar')
    expect(input.parentElement).not.toHaveAttribute('data-invalid')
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
  // :focus-visible을 getComputedStyle로 검증할 수 없다(findCssRule의 근거) —
  // 대신 실제로 주입된 CSSOM에서 규칙을 찾아 선언된 속성을 확인한다. 이 두 테스트는
  // "규칙이 무엇을 선언하는가"만 증명한다 — "그 규칙이 캐스케이드에서 이기는가"는
  // 증명하지 못한다(리뷰 라운드 1 C1/I1 — 아래 "actually wins the cascade" 테스트가
  // 그 몫을 담당한다). outline을 쓰던 이전 버전에서는 이 테스트가 outline은 비어
  // 있지 않고 border-*-color/box-shadow는 비어 있는 상태로 실패한다(직접 되돌려 확인).
  it('declares border-*-color + box-shadow, not a border-width change, on the focus rule so the control height cannot shift', () => {
    render(<Input />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, [':focus-visible'])

    expect(rule).toBeDefined()
    // 테두리 "두께"는 절대 건드리지 않는다 — border-width를 바꾸면 그만큼 높이가
    // 흔들린다. box-shadow도 outline(아래 forced-colors 테스트)도 레이아웃을
    // 차지하지 않으므로 --uikit-control-height-*는 포커스와 무관하게 고정된다.
    expect(rule?.style.borderWidth).toBe('')
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-focus-ring)')
    expect(rule?.style.boxShadow).toContain('color-mix')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-focus-ring)')
  })

  // isInvalid + focus 조합. outline-color만 덮어쓰던 이전 규칙은 outline이 사라지며
  // 대상을 잃었으므로, danger 링이 실제로 선언은 되는지 확인한다("이긴다"는 아래
  // cascade 테스트가 확인한다).
  it('declares the danger ring, not the default focus ring, when invalid and focused at the same time', () => {
    render(<Input isInvalid />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['data-invalid', ':focus-visible'])

    expect(rule).toBeDefined()
    // 이 규칙은 색만 danger로 갈아끼운다 — 투명 아웃라인은 위 focus 규칙에서
    // 그대로 상속되므로 여기서 다시 선언하지 않는다(아래 forced-colors 테스트가
    // invalid+focus 조합에서도 아웃라인이 살아 있는지 실제 엘리먼트로 확인한다).
    expect(rule?.style.outlineStyle).toBe('')
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-danger-ring)')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-danger-ring)')
  })

  // 읽기 전용 + 포커스, 유효한 값 회귀 테스트(2026-08-10 결정 + 리뷰 라운드 2 C1
  // 정정, 스펙 §2 "읽기 전용일 때의 포커스"). 링을 primary 색으로 두르면 편집할
  // 수 없는 필드에 "여기 입력하세요"로 읽힌다 — 그래서 링을 지운다. 테두리 색은
  // border-strong이 아니라 fg-muted다 — border-strong은 outline variant(기본값)의
  // 쉬는 테두리와 같은 토큰이라, 그걸 쓰면 포커스 전후로 아무 시각적 변화가 없다
  // (리뷰 라운드 2 C1 — Chrome에서 byte 단위로 측정해 발견된 회귀). fragments에
  // ':not('을 넣어 바로 아래 invalid 쪽 규칙과 구분한다 — 둘 다 'data-read-only'와
  // ':focus-visible'을 selectorText에 포함해 그것만으로는 findCssRule이 모호하게
  // 첫 번째 매칭(이 규칙)을 돌려준다.
  it('declares a neutral (non-variant) border and no ring on the focus rule when read-only and valid', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['[data-read-only]:not(', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-fg-muted)')
    expect(rule?.style.boxShadow).toBe('none')
  })

  // 리뷰 라운드 2 C2 회귀 테스트. read-only+invalid+focus 규칙은 danger 테두리를
  // 건드리면 안 되므로 border-top-color를 전혀 선언하지 않아야 한다 — box-shadow만
  // none으로 없앤다. fragments의 '[data-read-only][data-invalid]'는 위 규칙(사이에
  // ':not('이 끼어 있다)과 겹치지 않는 고유 부분 문자열이다.
  it('declares only box-shadow: none — no border-color — on the focus rule when read-only and invalid', () => {
    render(<Input isReadOnly isInvalid defaultValue="고정값" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['[data-read-only][data-invalid]', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.borderTopColor).toBe('')
    expect(rule?.style.boxShadow).toBe('none')
  })

  // 리뷰 라운드 1 C1/I1 회귀 테스트. 위 두 테스트는 규칙이 "선언"하는 내용만
  // 확인해 캐스케이드에서 실제로 이기는지는 증명하지 못했다 — 그 틈으로 실제
  // 버그가 통과했다: focus 규칙이 variant 규칙보다 소스 순서상 앞에 있어서
  // border-color가 outline/filled variant에 항상 졌는데도(둘 다 specificity
  // (0,1,0)) 위 두 테스트는 초록불이었다. 여기서는 실제로 포커스를 건 뒤
  // getComputedStyle로 "이긴 값"을 읽는다.
  //
  // getComputedStyle(group).borderTopColor를 바로 읽지 않고 임의 attribute를
  // 하나 세팅하는 이유: jsdom의 getComputedStyle 캐시는 attribute mutation으로만
  // 무효화된다(Switch.test.tsx의 동일한 근거) — .focus()는 attribute를 건드리지
  // 않으므로 강제로 무효화해야 방금 건 포커스가 반영된 값을 읽는다.
  //
  // border-top-color는 진짜 longhand라 var()가 있어도 텍스트를 보존한다. variant
  // 규칙의 `border-color` shorthand는 var()가 있어 jsdom이 개별 값으로 못 펴
  // longhand를 초기값(rgb(0, 0, 0))으로 돌려놓는데, focus 규칙이 소스 순서상
  // 뒤에서 border-top-color를 직접 선언해야만 그 초기화를 다시 덮어쓸 수 있다 —
  // 그래서 이 값이 정확히 순서(승패)를 가른다. 실제로 focus 규칙을 variant
  // 앞으로 되돌려 이 단언이 'rgb(0, 0, 0)'으로 실패하는 것을 확인했다(리포트 참고).
  it('actually wins the cascade over the variant border-color when focused (not just declares it)', () => {
    render(<Input />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).borderTopColor).toBe('var(--uikit-color-focus-ring)')
  })

  // 같은 근거로 invalid+focus 조합도 "이기는지"까지 확인한다.
  it('actually wins the cascade with the danger ring color when invalid and focused (not just declares it)', () => {
    render(<Input isInvalid />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).borderTopColor).toBe('var(--uikit-color-danger-ring)')
  })

  // 같은 기법으로 read-only+focus(valid) 조합이 기본 focus 링을 실제로 이기는지
  // 확인한다. 색은 fg-muted다(리뷰 라운드 2 C1 — border-strong은 outline variant의
  // 쉬는 테두리와 같아 실질적으로 죽은 값이었다). 이 규칙을 focus 규칙보다 앞에
  // 두면(소스 순서 역전) 동률 specificity에서 나중 규칙이 이기므로 borderTopColor가
  // 다시 focus-ring이 되어 이 테스트가 실패한다(직접 순서를 바꿔 확인했다 — 리포트
  // 참고).
  it('actually wins the cascade over the default focus ring when read-only and focused (not just declares it)', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    const computed = getComputedStyle(group)
    expect(computed.borderTopColor).toBe('var(--uikit-color-fg-muted)')
    expect(computed.boxShadow).toBe('none')
  })

  // 리뷰 라운드 2 I1 회귀 테스트. 위 두 "declares" 테스트는 규칙이 선언하는 내용만
  // 증명하고, 실제로 값이 달라지는지는 증명하지 못한다 — 정확히 그 틈으로 C1 버그가
  // 통과했다(포커스 전후로 borderTopColor가 byte 단위로 동일했는데도 "선언은 있다"는
  // 이유로 테스트가 초록불이었다). 여기서는 같은 엘리먼트에서 포커스 전/후 값을 직접
  // 비교한다.
  //
  // 이 비교가 의미 있으려면 포커스 이전 값도 실제 토큰 문자열이어야 한다 — variant
  // 규칙의 border-color가 여전히 shorthand였다면 jsdom이 그 값을 못 펴 초기값
  // (rgb(0, 0, 0))을 돌려주고, 그 인위적인 값과 비교해도 "달라 보이지만 실제로는
  // 아무것도 증명하지 못하는" 거짓 양성 테스트가 된다(리뷰가 지적한 지점). 그래서
  // outline variant의 border-color를 longhand로 바꿔, 포커스 이전 값도 실제
  // border-strong 토큰으로 읽히게 만들었다(위 변경 참고) — 그 결과 이 비교는 진짜
  // "fg-muted ≠ border-strong"을 확인한다.
  it('actually differs in border color between unfocused and focused when read-only and valid', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    group.setAttribute('data-force-recompute', '')
    const unfocused = getComputedStyle(group).borderTopColor
    expect(unfocused).toBe('var(--uikit-color-border-strong)')

    input.focus()
    group.setAttribute('data-force-recompute', 'again')
    const focused = getComputedStyle(group).borderTopColor
    expect(focused).toBe('var(--uikit-color-fg-muted)')

    expect(focused).not.toBe(unfocused)
  })

  // 리뷰 라운드 2 C2 회귀 테스트. 이전 판은 read-only가 invalid+focus까지 이겨서
  // danger 테두리를 지웠는데(원래 규칙이 border-*-color를 border-strong으로 다시
  // 선언했다), 리뷰가 그 판단을 뒤집었다: primary 링은 "여기 입력하세요"라는
  // 지시라 편집 불가능한 필드에는 거짓이지만, danger 테두리는 "이 값은 검증에
  // 실패했다"는 서술이라 편집 가능 여부와 무관하게 계속 참이다. 그래서 danger
  // 테두리는 남고 글로우(box-shadow)만 없어져야 한다.
  it('keeps the danger border but removes the glow when read-only, invalid, and focused all at once', () => {
    render(<Input isReadOnly isInvalid defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    const computed = getComputedStyle(group)
    expect(computed.borderTopColor).toBe('var(--uikit-color-danger-ring)')
    expect(computed.boxShadow).toBe('none')
  })

  /*
   * 최종 리뷰 C1 회귀 테스트 — forced-colors(Windows 고대비) 모드에서도 포커스
   * 표시가 남아야 한다. 그 모드는 box-shadow를 none으로 강제하고 border-color를
   * 상태와 무관하게 시스템 색으로 덮으므로, 링과 테두리 색이 동시에 사라져
   * 포커스가 걸린 컨트롤이 안 걸린 것과 똑같이 보였다(WCAG 2.4.7, Level A).
   *
   * jsdom은 forced-colors를 흉내내지 못하므로 "고대비 모드에서 보인다"를 직접
   * 관찰할 수는 없다. 대신 그 모드에서 유일하게 살아남는 조합 — outline-color만
   * 시스템 색으로 강제되고 outline-style/-width는 저자 값이 유지된다 — 이 실제
   * 포커스된 엘리먼트에 캐스케이드 결과로 적용되는지를 확인한다. 아웃라인 선언을
   * 지우면 outlineStyle이 ''가 되어 이 테스트가 실패한다(제거해 확인).
   */
  it('keeps a transparent outline while focused, so forced-colors mode still has a focus indicator', () => {
    render(<Input />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')
    const computed = getComputedStyle(group)

    expect(computed.outlineStyle).toBe('solid')
    expect(computed.outlineWidth).toBe('var(--uikit-border-width-thick)')
    // 평소(고대비 아님)에는 완전히 투명해서 보이지 않아야 한다 — 그래야 스펙 §2가
    // 고른 "아웃라인이 붕 뜨지 않는 모양"이 그대로 유지된다.
    expect(computed.outlineColor).toBe('rgba(0, 0, 0, 0)')
    expect(computed.outlineOffset).toBe('var(--uikit-border-width-thin)')
  })

  it('does not draw that outline when the control is not focused', () => {
    render(<Input />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    expect(getComputedStyle(group).outlineStyle).not.toBe('solid')
  })

  it('still has the transparent outline when invalid and focused, inheriting it from the focus rule', () => {
    render(<Input isInvalid />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).outlineStyle).toBe('solid')
  })

  // 읽기 전용일 때도 고대비 모드용 투명 아웃라인은 지우지 않는다 — 그 모드에서는
  // 저자가 지정한 테두리 색이 시스템 색으로 덮이므로 아웃라인이 유일하게 남는
  // 상태 신호다(스펙 §2 "읽기 전용일 때의 포커스"). read-only+focus 규칙은 색과
  // box-shadow만 덮어쓰고 outline은 다시 선언하지 않으므로 위 focus 규칙에서
  // 그대로 상속된다.
  it('still has the transparent outline when read-only and focused, inheriting it from the focus rule', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    expect(getComputedStyle(group).outlineStyle).toBe('solid')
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
