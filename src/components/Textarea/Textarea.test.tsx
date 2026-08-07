import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Textarea } from './Textarea'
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

  it('maps isDisabled to the native disabled attribute', () => {
    render(<Textarea isDisabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()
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

  it('spreads native props onto the textarea', () => {
    render(<Textarea placeholder="자세히 설명해주세요" data-testid="detail" />)
    expect(screen.getByTestId('detail')).toHaveAttribute('placeholder', '자세히 설명해주세요')
  })
})
