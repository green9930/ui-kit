import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Radio } from './Radio'
import '../../styles/tokens.css'

describe('Radio', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal size rule on the root label (Layer 2 — className override)', () => {
    render(<Radio className="consumer-override" />)
    const root = screen.getByRole('radio').closest('label') as HTMLElement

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
    render(<Radio />)
    expect(screen.getByRole('radio')).not.toBeChecked()
  })

  it('is uncontrolled and toggles internal state when checked is omitted', async () => {
    const user = userEvent.setup()
    render(<Radio defaultChecked={false} />)
    const radio = screen.getByRole('radio')
    await user.click(radio)
    expect(radio).toBeChecked()
  })

  it('is controlled and does not toggle on its own when checked is provided', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Radio checked={false} onChange={onChange} />)
    const radio = screen.getByRole('radio')
    await user.click(radio)
    expect(radio).not.toBeChecked()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('passes value through for use inside a radio group', () => {
    render(<Radio value="option-a" name="group" />)
    expect(screen.getByRole('radio')).toHaveAttribute('value', 'option-a')
  })

  it('reflects size and colorScheme as data attributes on the root label', () => {
    render(<Radio size="lg" colorScheme="danger" />)
    const root = screen.getByRole('radio').closest('label') as HTMLElement
    expect(root).toHaveAttribute('data-size', 'lg')
    expect(root).toHaveAttribute('data-scheme', 'danger')
  })

  it('marks invalid with aria-invalid on the input and a data attribute on the root', () => {
    render(<Radio isInvalid />)
    const radio = screen.getByRole('radio')
    expect(radio).toHaveAttribute('aria-invalid', 'true')
    expect(radio.closest('label')).toHaveAttribute('data-invalid', 'true')
  })

  it('renders the label text passed as children', () => {
    render(<Radio>옵션 A</Radio>)
    expect(screen.getByText('옵션 A')).toBeInTheDocument()
  })

  it('forwards ref to the native input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Radio ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  // clip-rect로만 숨겨야 한다는 규약의 회귀 테스트. display:none/visibility:hidden으로
  // 숨겼다면 포커스를 받을 수 없어 이 테스트가 실패한다.
  it('stays focusable despite being visually hidden by the clip-rect technique', () => {
    render(<Radio />)
    const radio = screen.getByRole('radio')
    radio.focus()
    expect(radio).toBe(document.activeElement)
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<Radio disabled defaultChecked={false} />)
    const radio = screen.getByRole('radio')
    await user.click(radio)
    expect(radio).not.toBeChecked()
    expect(radio).toBeDisabled()
  })

  it('behaves as a native radio group — only one stays checked', async () => {
    const user = userEvent.setup()
    function Group() {
      return (
        <div>
          <Radio name="plan" defaultChecked value="free" aria-label="free" />
          <Radio name="plan" value="pro" aria-label="pro" />
        </div>
      )
    }
    render(<Group />)
    const [free, pro] = screen.getAllByRole('radio')
    expect(free).toBeChecked()
    await user.click(pro)
    expect(pro).toBeChecked()
    expect(free).not.toBeChecked()
  })

  // C1 회귀 테스트. 그룹 배타 선택 시 브라우저는 형제(free)를 change 이벤트 없이
  // uncheck하므로 free의 React 상태(그리고 data-checked)는 낡을 수 있다("best-effort").
  // 하지만 실제로 그려지는 면(.face)은 반드시 네이티브 :checked를 따라가야 한다 —
  // 그게 사용자가 보는 화면이다. 이 테스트는 data-checked가 아니라 .face의 계산된
  // 배경색으로 검증해서, data-checked만 보는 assertion은 못 잡는 시각적 desync를 잡는다.
  it('draws the checked face from the native :checked state after a sibling in the group is deselected, even if data-checked lags', async () => {
    const user = userEvent.setup()
    function Group() {
      return (
        <div>
          <Radio name="plan-visual" defaultChecked value="free" aria-label="free" />
          <Radio name="plan-visual" value="pro" aria-label="pro" />
        </div>
      )
    }
    render(<Group />)
    const [free, pro] = screen.getAllByRole('radio')
    const freeFace = free.nextElementSibling as HTMLElement
    const proFace = pro.nextElementSibling as HTMLElement

    await user.click(pro)

    expect(free).not.toBeChecked()
    expect(pro).toBeChecked()
    // 실제 화면: free는 더 이상 채워진 면이 아니어야 하고 pro는 채워져야 한다.
    expect(getComputedStyle(freeFace).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(proFace).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
  })

  // C1의 근본 원인을 소스 레벨에서 다시 잠근다 — Checkbox.test.tsx의 같은 테스트와
  // 동일한 근거(jsdom의 getComputedStyle 캐시 한계).
  it('draws the face from :checked in the stylesheet source, not from data-checked', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/Radio/Radio.module.css'), 'utf-8')
    expect(css).toMatch(/\.input:where\(:checked\)[^{]*\+\s*\.face/)
    expect(css).not.toMatch(/\[data-checked\]\)\s+\.face/)
  })
})
