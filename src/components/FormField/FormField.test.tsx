import {
  createRef,
  useEffect,
  useState,
  type InputHTMLAttributes,
  type ReactElement,
} from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormField } from './FormField'
import type { FieldControlProps } from './useFieldWiring'
import { Input } from '../Input'
import { Textarea } from '../Textarea'
import { Checkbox } from '../Checkbox'
import '../../styles/tokens.css'

describe('FormField', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // ---- 기본 배선: id/htmlFor ----

  it('connects the label to the control via a generated id, without hardcoding the id format', () => {
    render(
      <FormField label="이메일">
        <input />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    const input = screen.getByRole('textbox')
    // 생성된 id의 정확한 문자열(useId 포맷)은 구현 세부사항이라 관계만 확인한다.
    expect(label.getAttribute('for')).toBe(input.getAttribute('id'))
    expect(label.getAttribute('for')).not.toBeNull()
  })

  it('does not render a label element when label is not passed', () => {
    render(
      <FormField>
        <input />
      </FormField>,
    )
    expect(document.querySelector('label')).toBeNull()
  })

  // ---- helperText / errorMessage 전환 ----

  it('renders helperText and points aria-describedby at it when there is no error', () => {
    render(
      <FormField label="이메일" helperText="회사 이메일을 입력하세요">
        <input />
      </FormField>,
    )
    const input = screen.getByRole('textbox')
    const helper = screen.getByText('회사 이메일을 입력하세요')
    expect(input.getAttribute('aria-describedby')).toBe(helper.getAttribute('id'))
  })

  it('renders errorMessage instead of helperText when both are given, and points aria-describedby at the error', () => {
    render(
      <FormField label="이메일" helperText="도움말" errorMessage="이메일 형식이 올바르지 않습니다">
        <input />
      </FormField>,
    )
    expect(screen.queryByText('도움말')).toBeNull()
    const error = screen.getByText('이메일 형식이 올바르지 않습니다')
    expect(error).toHaveAttribute('role', 'alert')
    const input = screen.getByRole('textbox')
    expect(input.getAttribute('aria-describedby')).toBe(error.getAttribute('id'))
  })

  it('has no aria-describedby when neither helperText nor errorMessage nor a consumer value is given', () => {
    render(
      <FormField label="이메일">
        <input />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby')
  })

  // ---- aria-invalid ----

  it('sets aria-invalid when errorMessage is present, even though isInvalid was never passed', () => {
    render(
      <FormField label="이메일" errorMessage="에러">
        <input />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
  })

  it('sets aria-invalid from isInvalid alone when there is no errorMessage', () => {
    render(
      <FormField label="이메일" isInvalid helperText="도움말">
        <input />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
    // helperText는 isInvalid만으로는 대체되지 않는다 — errorMessage가 있을 때만 숨는다.
    expect(screen.getByText('도움말')).toBeInTheDocument()
  })

  it('does not set aria-invalid when neither isInvalid nor errorMessage is present', () => {
    render(
      <FormField label="이메일">
        <input />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid')
  })

  // ---- required ----

  it('renders the required marker on the label and injects the native required attribute', () => {
    render(
      <FormField label="이메일" isRequired data-testid="field">
        <input />
      </FormField>,
    )
    const field = screen.getByTestId('field')
    expect(field.querySelector('[aria-hidden="true"]')?.textContent).toContain('*')
    expect(screen.getByRole('textbox')).toBeRequired()
  })

  // ---- isDisabled: 라벨과 컨트롤이 함께 흐려진다(최종 리뷰 I4) ----

  /*
   * Label은 htmlFor로 외부 컨트롤을 가리킬 뿐 감싸지 않아 disabled 상태를 스스로
   * 알 수 없고, 그래서 Tier 1은 "소비자(또는 나중의 FormField)가 얹어준다"는
   * 전제로 data-disabled 훅만 열어 뒀다. FormField가 그 "나중의 FormField"인데
   * 아무도 그 훅을 쓰지 않아, 흐려진 컨트롤 옆에 멀쩡한 대비의 라벨이 남아 있었다.
   */
  it('greys out the label together with the control when isDisabled is set', () => {
    render(
      <FormField label="이메일" isDisabled>
        <Input />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement

    expect(label).toHaveAttribute('data-disabled')
    // 실제로 흐려지는지까지 확인한다 — 속성만 붙고 규칙이 안 걸리면 의미가 없다.
    expect(getComputedStyle(label).color).toBe('var(--uikit-color-disabled-fg)')
    expect(screen.getByRole('textbox')).toBeDisabled()
  })

  // data-disabled를 false로 넘기면 React가 data-disabled="false"를 그리고 CSS의
  // [data-disabled]는 값이 아니라 존재로 매칭해 흐린 상태가 그대로 남는다.
  it('does not leave a data-disabled attribute on the label when isDisabled is false', () => {
    render(
      <FormField label="이메일">
        <Input />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement

    expect(label).not.toHaveAttribute('data-disabled')
    expect(getComputedStyle(label).color).not.toBe('var(--uikit-color-disabled-fg)')
    expect(screen.getByRole('textbox')).not.toBeDisabled()
  })

  it('lets a consumer-supplied disabled win over isDisabled, even when it disagrees', () => {
    render(
      <FormField label="이메일" isDisabled>
        <input disabled={false} />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).not.toBeDisabled()
    // 라벨은 FormField 자신의 선언을 따른다 — 라벨의 흐림은 컨트롤이 아니라
    // FormField가 말하는 "이 필드는 비활성"의 시각 표현이다.
    expect(screen.getByText('이메일').closest('label')).toHaveAttribute('data-disabled')
  })

  // ---- 소비자 값이 이긴다: 주입 우선순위 충돌 케이스 ----

  it('lets a consumer-supplied id win, and points the label at that id instead of the generated one', () => {
    render(
      <FormField label="이메일">
        <input id="custom-id" />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    expect(screen.getByRole('textbox')).toHaveAttribute('id', 'custom-id')
    expect(label).toHaveAttribute('for', 'custom-id')
  })

  it('lets a consumer-supplied aria-invalid win over the computed value, even when it disagrees (errorMessage present, consumer says false)', () => {
    render(
      <FormField label="이메일" errorMessage="에러">
        <input aria-invalid="false" />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'false')
  })

  it('lets a consumer-supplied required win over isRequired, even when it disagrees (isRequired true, consumer says false)', () => {
    render(
      <FormField label="이메일" isRequired>
        <input required={false} />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).not.toBeRequired()
  })

  it('merges aria-describedby instead of overwriting it, joining the FormField id and the consumer id', () => {
    render(
      <FormField label="이메일" helperText="도움말">
        <input aria-describedby="consumer-hint" />
      </FormField>,
    )
    const helper = screen.getByText('도움말')
    const input = screen.getByRole('textbox')
    const describedBy = input.getAttribute('aria-describedby')
    expect(describedBy).toContain(helper.getAttribute('id') as string)
    expect(describedBy).toContain('consumer-hint')
  })

  it('does not touch a consumer-supplied aria-describedby when FormField has no helper or error to add', () => {
    render(
      <FormField label="이메일">
        <input aria-describedby="consumer-hint" />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'consumer-hint')
  })

  // ---- size: 라벨에만 전파, 컨트롤에는 전파하지 않는다 ----

  // Label이 2026-08-10 결정으로 공유 타입 스케일 대신 전용 컴포넌트 토큰
  // (--uikit-label-font-size-*)을 읽게 되면서 기대값도 그쪽으로 옮겼다
  // (Label.test.tsx와 동일한 토큰).
  it('propagates size to the label font-size but not onto the control', () => {
    render(
      <FormField label="이메일" size="lg">
        <Input data-testid="input" />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    expect(getComputedStyle(label).fontSize).toBe('var(--uikit-label-font-size-lg)')
    // Input 자신의 size 기본값(md)이 그대로 유지된다 — FormField의 size가 흘러들어가지 않는다.
    const group = screen.getByTestId('input').parentElement as HTMLElement
    expect(group).toHaveAttribute('data-size', 'md')
  })

  it('defaults label size to md', () => {
    render(
      <FormField label="이메일">
        <input />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    expect(getComputedStyle(label).fontSize).toBe('var(--uikit-label-font-size-md)')
  })

  // ---- hideLabel: 시각적으로만 숨김, 접근성 트리에는 남는다 ----

  it('keeps the label in the accessibility tree (computed accessible name) when hideLabel is set', () => {
    render(
      <FormField label="이메일" hideLabel>
        <input />
      </FormField>,
    )
    // 속성이 아니라 실제 계산된 접근 가능한 이름으로 검증한다 — getByRole의 name
    // 매칭은 label→control 연결을 그대로 따라가므로, 클립 기법이 aria-hidden이나
    // display:none으로 새는 순간 이 쿼리가 실패한다.
    expect(screen.getByRole('textbox', { name: '이메일' })).toBeInTheDocument()
  })

  it('visually clips the label element when hideLabel is set, without display:none or visibility:hidden', () => {
    render(
      <FormField label="이메일" hideLabel>
        <input />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    const computed = getComputedStyle(label)
    expect(computed.position).toBe('absolute')
    expect(computed.width).toBe('1px')
    expect(computed.height).toBe('1px')
    expect(computed.overflow).toBe('hidden')
    expect(computed.display).not.toBe('none')
    expect(computed.visibility).not.toBe('hidden')
  })

  it('does not clip the label when hideLabel is false (default)', () => {
    render(
      <FormField label="이메일">
        <input />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    expect(getComputedStyle(label).position).not.toBe('absolute')
  })

  // ---- 유효하지 않은/단일하지 않은 children: 조용히 삼키지 않는다 ----

  it('warns and still renders both elements when children is more than one element', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <FormField label="이메일">
        <>
          <input data-testid="a" />
          <input data-testid="b" />
        </>
      </FormField>,
    )
    expect(screen.getByTestId('a')).toBeInTheDocument()
    expect(screen.getByTestId('b')).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('warns and still renders the text when children is a plain text node', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    // 타입은 ReactElement를 요구하지만, JS 소비자나 `as any` 우회까지 런타임에서 막는다.
    render(<FormField label="이메일">{'plain text' as unknown as never}</FormField>)
    expect(screen.getByText('plain text')).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('warns and still renders the contents when children is a Fragment', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <FormField label="이메일">
        <>
          <input data-testid="fragment-child" />
        </>
      </FormField>,
    )
    expect(screen.getByTestId('fragment-child')).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('warns and renders nothing extra when children is null', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<FormField label="이메일">{null as unknown as never}</FormField>)
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('does not warn when children is exactly one control element', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <FormField label="이메일">
        <input />
      </FormField>,
    )
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  // 리뷰 라운드 1 minor: {items.map(...)}처럼 결과적으로 원소가 하나뿐인 배열은
  // "여러 개"가 아니라 그 하나를 컨트롤로 본다 — 경고 없이, 배선도 정상 적용된다.
  it('treats a single-element array as one control, not as "multiple" — wiring still applies', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <FormField label="이메일">
        {/* 타입은 ReactElement 하나를 요구하지만, {items.map(...)}가 실제로 만들어내는
            건 배열이다 — 그 런타임 모양을 그대로 재현하려고 as unknown으로 우회한다. */}
        {[<input key="only" data-testid="only" />] as unknown as ReactElement<FieldControlProps>}
      </FormField>,
    )
    const control = screen.getByTestId('only')
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement

    expect(control).toBeInTheDocument()
    expect(consoleError).not.toHaveBeenCalled()
    expect(label.getAttribute('for')).toBe(control.getAttribute('id'))
    consoleError.mockRestore()
  })

  // ---- 실제 Tier 1 컨트롤(Input)과의 통합 ----

  it('wires correctly with the real Input component, not just a bare native input', () => {
    render(
      <FormField label="이메일" isRequired errorMessage="이메일 형식이 올바르지 않습니다">
        <Input />
      </FormField>,
    )
    const input = screen.getByRole('textbox')
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    const error = screen.getByText('이메일 형식이 올바르지 않습니다')

    expect(label.getAttribute('for')).toBe(input.getAttribute('id'))
    expect(input).toBeRequired()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.getAttribute('aria-describedby')).toBe(error.getAttribute('id'))
  })

  // ---- 리뷰 라운드 1 회귀: C1 / I2 ----

  /*
   * I2 수정(Input 등이 자기 rest보다 aria-invalid를 먼저 꺼내 한 번만 적용하도록
   * 바꾼 것)이 C1의 실패 형태를 컨트롤 쪽에서도 한 번 더 막아준다 — 그래서 실제
   * Input/Textarea/Checkbox로 C1을 재현하면 I2 수정 이후에는 통과해버려 FormField
   * 자신의 버그를 더 이상 가려내지 못한다(리뷰가 명시한 "defense on both sides").
   * C1을 FormField 하나만 고립시켜 검증하려면, I2 수정 *이전*의 취약한 순서
   * (`aria-invalid={isInvalid || undefined}`를 계산해두고 그 뒤에 `{...rest}`를
   * 펼치는) 그대로를 재현하는 합성 컨트롤이 필요하다 — 실제 컴포넌트를 다시
   * 취약하게 되돌릴 수는 없으니, 같은 모양의 최소 컴포넌트를 테스트 파일 안에 둔다.
   */
  // isRequired는 required(네이티브 속성)와 이름을 다르게 둔다 — Input의
  // isInvalid/aria-invalid 관계를 그대로 흉내내야 한다: 컨트롤 자신의 convenience
  // prop(isRequired)이 native 속성(required)을 rest 앞에서 미리 계산해두고,
  // FormField가 주입하는 raw `required` 키(rest를 통해 도착)가 그 뒤에서 경합한다.
  function LegacyStyleControl({
    isInvalid = false,
    isRequired = false,
    ...rest
  }: { isInvalid?: boolean; isRequired?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
    return (
      <input aria-invalid={isInvalid || undefined} required={isRequired} {...rest} />
    )
  }

  // C1: computedInvalid가 false일 때 `injected['aria-invalid'] = undefined`로 키
  // 자체를 만들면, cloneElement가 그 undefined 키까지 그대로 옮기고(순회가
  // `for (propName in config)`라 값이 undefined인 키도 옮겨진다) 위 같은 순서로
  // 짜인 컨트롤은 그 undefined가 자신의 계산값(true)을 지운다. FormField는 label
  // 배선만 쓰고 유효성 검증·필수 여부는 컨트롤이 스스로(isInvalid/isRequired) 들고
  // 있는, 실제로 보고된 시나리오. required 쪽도 같은 모양의 버그였다(리뷰 라운드
  // 1에서는 :176이 고쳐졌지만 이 테스트가 없어 그 수정 자체가 잠기지 않았다 —
  // 리뷰 라운드 2 N4): FormField 자신의 isRequired가 false일 때 옛 코드는
  // `injected.required = false`를 무조건 만들어, 컨트롤이 스스로 이미 true로
  // 계산해둔 required를 rest가 지나가며 false로 덮어썼다.
  it('does not strip a control-owned aria-invalid or required when FormField itself has nothing to say about either (C1)', () => {
    render(
      <FormField label="이메일">
        <LegacyStyleControl isInvalid isRequired />
      </FormField>,
    )
    const control = screen.getByRole('textbox')
    expect(control).toHaveAttribute('aria-invalid', 'true')
    expect(control).toBeRequired()
  })

  // 위 고립 테스트와 별개로, 실제 Tier 1 컴포넌트로도 같은 시나리오가 깨지지
  // 않는지 통합 수준에서 확인한다 — I2 수정 덕분에 지금은 이 조합도 안전하다.
  it('does not strip aria-invalid on the real Input/Textarea/Checkbox either, under the same conditions', () => {
    render(
      <FormField label="이메일">
        <Input isInvalid />
      </FormField>,
    )
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')

    render(
      <FormField label="자기소개">
        <Textarea isInvalid />
      </FormField>,
    )
    expect(screen.getAllByRole('textbox')[1]).toHaveAttribute('aria-invalid', 'true')

    // Checkbox를 여기 쓰는 건 FormField의 label 배선을 Checkbox에 권장하는 게
    // 아니다 — children JSDoc(위 FormFieldProps.children 참고)이 명시적으로
    // 경고하는 조합이다(Checkbox 자신의 children이 이미 라벨이라 FormField의
    // label과 겹친다). 아래는 children 없는 Checkbox로 aria-invalid 속성 배선만
    // 순수하게 확인하는 것이고, 실사용 패턴으로 읽으면 안 된다(리뷰 라운드 2 minor).
    render(
      <FormField label="약관 동의">
        <Checkbox isInvalid />
      </FormField>,
    )
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true')
  })

  // I2: FormField가 aria-invalid를 주입해도(errorMessage만으로 computedInvalid가
  // 참이 될 때) Input 자신은 그 표준 DOM prop을 몰라 data-invalid(빨간 테두리)를
  // 켜지 않았다 — aria-invalid는 참인데 시각적으로는 유효해 보이는 상태.
  it('makes the control look invalid (data-invalid), not just aria-invalid, when only errorMessage drives the state (I2)', () => {
    render(
      <FormField label="이메일" errorMessage="이메일 형식이 올바르지 않습니다">
        <Input />
      </FormField>,
    )
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.parentElement).toHaveAttribute('data-invalid', 'true')
  })

  // ---- 주입 계약의 런타임 검증(T2) ----

  // 검사가 setTimeout(0)으로 한 틱 미뤄졌으므로(F2), render()가 동기로 끝난
  // 시점에는 아직 타이머가 돌지 않았다. 아래 테스트들은 그 타이머가 실제로
  // 실행될 때까지 한 매크로태스크를 기다린 뒤 단언한다.
  const flushDeferredWiringCheck = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

  /*
   * cloneElement는 자식이 받은 props를 실제로 쓰는지까지 확인하지 못하고, 실패가
   * 완전히 조용하다 — id를 흘려버리는 컨트롤을 넣으면 <label for="...">가 아무것도
   * 가리키지 못해 접근 가능한 이름이 사라지는데 아무 경고도 나지 않는다. 아래
   * 첫 단언이 그 상태를 그대로 재현하고(getByRole의 name 매칭이 실패한다), 두 번째가
   * 이제는 경고가 난다는 것을 고정한다.
   */
  it('warns in dev when the child drops the injected id, leaving the label pointing at nothing', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    // props를 루트까지 전달하지 않는 컨트롤. id만 삼키고 나머지는 넘긴다.
    function DropsId({ id: _id, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
      return <input {...rest} />
    }

    render(
      <FormField label="이메일">
        <DropsId />
      </FormField>,
    )

    expect(screen.queryByRole('textbox', { name: '이메일' })).toBeNull()
    await flushDeferredWiringCheck()
    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('[FormField]'))
    consoleError.mockRestore()
  })

  it('does not warn when the child honors the injected id', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <FormField label="이메일">
        <Input />
      </FormField>,
    )
    expect(screen.getByRole('textbox', { name: '이메일' })).toBeInTheDocument()
    await flushDeferredWiringCheck()
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  // 소비자가 직접 id를 넘긴 경우에도 같은 계약이 적용된다 — 라벨이 그 id를 가리키므로
  // 컨트롤이 그것을 흘려버리면 결과는 똑같이 "이름 없는 컨트롤"이다.
  it('warns when the child drops a consumer-supplied id too', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    function DropsId({ id: _id, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
      return <input {...rest} />
    }

    render(
      <FormField label="이메일">
        <DropsId id="custom-id" />
      </FormField>,
    )

    await flushDeferredWiringCheck()
    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('custom-id'))
    consoleError.mockRestore()
  })

  /*
   * F2 회귀 테스트. 자식이 첫 커밋에는 null을 반환하고 자기 effect에서야 실제
   * 입력을 렌더하는 패턴(지연 마운트) — 부모(FormField)의 검사 effect가 자식보다
   * 늦게 걸리지만, 수정 전 코드는 그 안에서 곧바로 동기 검사를 돌려 자식의
   * setState가 아직 반영되지 않은 DOM을 보고 오탐했다. 게다가 의존성이 controlId
   * 하나뿐이라 그 오탐은 철회되지도 않았다.
   *
   * React는 같은 커밋의 passive effect를 자식→부모 순서로 몰아 실행하고, 그 안에서
   * 나온 setState는 그 플러시가 다 끝난 뒤에야 별도 커밋으로 처리된다 — 그래서
   * render()가 동기로 반환하는 시점에는 이미 두 번째 커밋(실제 입력이 그려진 커밋)
   * 까지 끝나 있다. 수정 전 코드는 첫 번째 커밋의 effect 플러시 *안에서* 동기로
   * 검사했으므로 그 시점엔 아직 입력이 없어 경고가 났고, 이 테스트의 render() 직후
   * 단언은 그 상태를 그대로 재현한다 — 수정 전 코드에서는 이 시점에 이미 경고가
   * 찍혀 있어 실패한다.
   */
  it('does not warn about a control that mounts only from its own effect, one tick later (F2)', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    function MountsFromOwnEffect(props: InputHTMLAttributes<HTMLInputElement>) {
      const [ready, setReady] = useState(false)
      useEffect(() => {
        setReady(true)
      }, [])
      return ready ? <input {...props} /> : null
    }

    render(
      <FormField label="이메일">
        <MountsFromOwnEffect />
      </FormField>,
    )

    // render()가 반환한 시점에 이미 자식의 지연 렌더까지 끝나 있다(위 주석 참고).
    expect(screen.getByRole('textbox', { name: '이메일' })).toBeInTheDocument()
    // 그런데도 검사 타이머는 아직 돌지 않았다 — 수정 전 코드라면 이 지점에서
    // 이미 경고가 찍혀 있어 아래 단언이 실패한다.
    expect(consoleError).not.toHaveBeenCalled()

    await flushDeferredWiringCheck()
    // 타이머가 돈 뒤에도 경고가 없어야 한다 — 그 시점에는 id가 이미 문서에 있다.
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  // ---- 그 외 관례 ----

  it('forwards ref to the root element', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <FormField ref={ref} label="이메일">
        <input />
      </FormField>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes on the root element', () => {
    render(
      <FormField label="이메일" className="extra" data-testid="field">
        <input />
      </FormField>,
    )
    expect(screen.getByTestId('field').className).toMatch(/\bextra$/)
  })

  it('spreads native props onto the root element', () => {
    render(
      <FormField label="이메일" data-testid="field">
        <input />
      </FormField>,
    )
    expect(screen.getByTestId('field')).toBeInTheDocument()
  })
})
