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

  // 읽기 전용 + 포커스, 테두리 색 규칙(2026-08-10 결정 + 리뷰 라운드 2 C1 정정 +
  // 리뷰 라운드 3 C3 정정, 스펙 §2 "읽기 전용일 때의 포커스"). 이 규칙은
  // invalid하지 않을 때만 매칭되고(:not([data-invalid])) border-*-color만
  // fg-muted로 선언한다 — box-shadow(링)는 더 이상 여기서 선언하지 않는다.
  // 링은 invalid 여부와 무관하게 항상 켜져야 해서(아래 별도 규칙) 이 규칙에서는
  // box-shadow를 건드리지 않는 것이 맞다. fragments에 ':not('을 넣어 바로 아래
  // "invalid 여부와 무관한 링" 규칙과 구분한다 — 그 규칙의 selectorText에는
  // '[data-read-only]:has(' 부분 문자열이 그대로 나타나는데, 이 규칙에는 사이에
  // ':not([data-invalid])'가 끼어 있어 나타나지 않는다.
  it('declares only the border color (fg-muted), not the ring, on the read-only+valid focus rule', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['[data-read-only]:not(', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.borderTopColor).toContain('var(--uikit-color-fg-muted)')
    expect(rule?.style.boxShadow).toBe('')
  })

  // 리뷰 라운드 3 C3 회귀 테스트. 라운드 2는 이 규칙을 invalid로 한정해 box-shadow:
  // none을 선언했는데, danger-border와 danger-ring이 같은 값이라(semantic.css)
  // 그 결과 읽기 전용 + invalid + 포커스에 시각적 변화가 전혀 남지 않았다(spec
  // 정정 커밋 b19134b). 지금은 invalid 여부와 무관하게 항상 매칭되는 별도 규칙이
  // 링을 fg-muted로 바꾼다 — border-color는 선언하지 않아 danger 테두리를
  // 건드리지 않는다. fragments의 '[data-read-only]:has('는 위 :not( 규칙과
  // 겹치지 않는 고유 부분 문자열이다(위 테스트 주석 참고).
  it('declares an fg-muted ring (not none) on the read-only focus rule regardless of invalid', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const group = screen.getByRole('textbox').parentElement as HTMLElement
    const rule = findCssRule(group.className, ['[data-read-only]:has(', ':focus-visible'])

    expect(rule).toBeDefined()
    expect(rule?.style.borderTopColor).toBe('')
    expect(rule?.style.boxShadow).toContain('color-mix')
    expect(rule?.style.boxShadow).toContain('var(--uikit-color-fg-muted)')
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
  // 확인한다. 테두리 색은 fg-muted, 링(box-shadow)도 fg-muted다(리뷰 라운드 3
  // C3 — 링을 없애는 대신 회색으로 바꾼다). 이 규칙들을 focus 규칙보다 앞에
  // 두면(소스 순서 역전) 동률 specificity에서 나중 규칙이 이기므로 두 값 모두
  // 원래 focus-ring 색으로 되돌아가 이 테스트가 실패한다(직접 순서를 바꿔
  // 확인했다 — 리포트 참고).
  it('actually wins the cascade over the default focus ring when read-only and focused (not just declares it)', () => {
    render(<Input isReadOnly defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    input.focus()
    group.setAttribute('data-force-recompute', '')

    const computed = getComputedStyle(group)
    expect(computed.borderTopColor).toBe('var(--uikit-color-fg-muted)')
    expect(computed.boxShadow).toContain('var(--uikit-color-fg-muted)')
  })

  // 리뷰 라운드 2 I1 회귀 테스트. 위 "declares" 테스트는 규칙이 선언하는 내용만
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
  //
  // **리뷰 라운드 3 캐비어트.** 이 테스트의 `not.toBe(unfocused)` 한 줄만으로는
  // C1을 못 잡는다 — 그 버그가 있던 상태(변환 전 shorthand)에서도 unfocused 쪽이
  // jsdom 초기값 'rgb(0, 0, 0)'으로 읽혀 focused 쪽('var(--uikit-color-focus-ring)'
  // 등 실제 토큰)과는 어차피 문자열이 달라 이 부등식 자체는 통과했을 것이다.
  // C1을 실제로 잡는 것은 이 부등식을 감싸는 위아래의 구체값 단언
  // (`toBe('var(--uikit-color-border-strong)')`/`toBe('var(--uikit-color-fg-muted)')`)
  // 이다 — 나중에 "부등식이 있으니 구체값 단언은 중복"이라고 판단해 지우면 이
  // 테스트가 다시 무력해진다. 지우지 말 것.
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

  // 리뷰 라운드 3 C3 회귀 테스트. 라운드 2는 read-only가 invalid+focus까지 이겨서
  // danger 테두리를 지우는 대신 box-shadow만 없앴는데, danger-border와
  // danger-ring이 같은 값이라(semantic.css) 그 상태에서 읽기 전용 + invalid +
  // 포커스는 포커스 전후로 아무것도 안 바뀌었다(spec 정정 커밋 b19134b). 지금은
  // danger 테두리는 그대로 두고 링을 fg-muted로 켠다 — border-color는 문자열이
  // danger-border → danger-ring으로 바뀌지만 두 토큰이 같은 값이라 실제로는
  // 아무 것도 안 바뀐다(I2로 unfocused 쪽 danger-border를 longhand로 읽을 수
  // 있게 됐기 때문에 이 사실 자체를 여기서 관찰할 수 있다).
  //
  // **리뷰 라운드 4 캐비어트(I4).** 아래 마지막 줄의 `not.toBe(unfocusedShadow)`가
  // 이 비교의 핵심이 아니다 — C3 결함을 다시 넣고 구체값 단언(`toBe`/`toContain`)만
  // 지워보면 이 부등식은 여전히 통과한다: 결함이 있는 상태에서도 unfocusedShadow는
  // `''`, focusedShadow는 `'none'`이라 문자열로는 그냥 다르기 때문이다(리뷰가 직접
  // 재현해 확인). C3를 실제로 잡는 것은 그 앞의 구체값 단언들
  // (`toBe('var(--uikit-color-danger-border)')`, `toBe('')`,
  // `toBe('var(--uikit-color-danger-ring)')`, `toContain('var(--uikit-color-fg-muted)')`)
  // 이다 — 부등식은 그 결과를 요약해 보여주는 문서일 뿐이다. "부등식이 있으니
  // 구체값 단언은 중복"이라고 판단해 지우면 이 테스트가 무력해진다. 지우지 말 것
  // (Textarea.test.tsx의 형제 테스트, 그리고 위 valid 쪽 테스트와 동일한 경고).
  it('actually differs between unfocused and focused when read-only and invalid (regression for C3)', () => {
    render(<Input isReadOnly isInvalid defaultValue="고정값" />)
    const input = screen.getByRole('textbox')
    const group = input.parentElement as HTMLElement

    group.setAttribute('data-force-recompute', '')
    const unfocusedBorder = getComputedStyle(group).borderTopColor
    const unfocusedShadow = getComputedStyle(group).boxShadow
    expect(unfocusedBorder).toBe('var(--uikit-color-danger-border)')
    // 아무 규칙도 box-shadow를 선언하지 않는 쉬는 상태에서 jsdom의 getComputedStyle은
    // 초기값을 문자열 'none'이 아니라 빈 문자열로 돌려준다 — 'none'을 기대하면
    // 이 assertion 자체가 항상 실패한다(직접 실행해 확인).
    expect(unfocusedShadow).toBe('')

    input.focus()
    group.setAttribute('data-force-recompute', 'again')
    const focusedBorder = getComputedStyle(group).borderTopColor
    const focusedShadow = getComputedStyle(group).boxShadow
    expect(focusedBorder).toBe('var(--uikit-color-danger-ring)')
    expect(focusedShadow).toContain('var(--uikit-color-fg-muted)')

    expect(focusedShadow).not.toBe(unfocusedShadow)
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
