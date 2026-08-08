import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormField } from './FormField'
import { Input } from '../Input'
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

  it('propagates size to the label font-size but not onto the control', () => {
    render(
      <FormField label="이메일" size="lg">
        <Input data-testid="input" />
      </FormField>,
    )
    const label = screen.getByText('이메일').closest('label') as HTMLLabelElement
    expect(getComputedStyle(label).fontSize).toBe('var(--uikit-font-size-md)')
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
    expect(getComputedStyle(label).fontSize).toBe('var(--uikit-font-size-sm)')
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
