import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Checkbox } from './Checkbox'
import '../../styles/tokens.css'

describe('Checkbox', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // Button과 동일한 회귀 테스트 대상이지만, 소비자가 className을 붙일 수 있는 유일한
  // 요소는 label(.root)이다 — face/input은 내부 구현이라 훅이 없다.
  it('lets a consumer class win over the internal size rule on the root label (Layer 2 — className override)', () => {
    render(<Checkbox className="consumer-override" />)
    const root = screen.getByRole('checkbox').closest('label') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        gap: 999px;
      }
    `
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(root).gap).toBe('999px')
  })

  it('renders unchecked by default', () => {
    render(<Checkbox />)
    expect(screen.getByRole('checkbox')).not.toBeChecked()
  })

  it('is uncontrolled and toggles internal state when checked is omitted', async () => {
    const user = userEvent.setup()
    render(<Checkbox defaultChecked={false} />)
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
  })

  it('is controlled and does not toggle on its own when checked is provided', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Checkbox checked={false} onChange={onChange} />)
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    // 제어 모드에서는 소비자가 checked를 갱신해줘야 실제로 바뀐다 — 우리가 대신
    // 상태를 들고 있지 않는다.
    expect(checkbox).not.toBeChecked()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('sets the indeterminate DOM property via a ref effect, not an attribute', () => {
    render(<Checkbox indeterminate />)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(checkbox.indeterminate).toBe(true)
    expect(checkbox).not.toHaveAttribute('indeterminate')
  })

  it('exposes aria-checked="mixed" while indeterminate', () => {
    render(<Checkbox indeterminate />)
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed')
  })

  it('updates the indeterminate DOM property when the prop changes across renders', () => {
    const { rerender } = render(<Checkbox indeterminate />)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(checkbox.indeterminate).toBe(true)
    rerender(<Checkbox indeterminate={false} />)
    expect(checkbox.indeterminate).toBe(false)
  })

  it('reflects size and colorScheme as data attributes on the root label', () => {
    render(<Checkbox size="lg" colorScheme="danger" />)
    const root = screen.getByRole('checkbox').closest('label') as HTMLElement
    expect(root).toHaveAttribute('data-size', 'lg')
    expect(root).toHaveAttribute('data-scheme', 'danger')
  })

  it('marks invalid with aria-invalid on the input and a data attribute on the root', () => {
    render(<Checkbox isInvalid />)
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(checkbox.closest('label')).toHaveAttribute('data-invalid', 'true')
  })

  it('reflects labelPlacement as a data attribute', () => {
    render(<Checkbox labelPlacement="start">동의합니다</Checkbox>)
    expect(screen.getByRole('checkbox').closest('label')).toHaveAttribute(
      'data-label-placement',
      'start',
    )
  })

  it('renders the label text passed as children', () => {
    render(<Checkbox>이용약관에 동의합니다</Checkbox>)
    expect(screen.getByText('이용약관에 동의합니다')).toBeInTheDocument()
  })

  it('forwards ref to the native input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Checkbox ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<Checkbox disabled defaultChecked={false} />)
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(checkbox).not.toBeChecked()
    expect(checkbox).toBeDisabled()
  })
})
