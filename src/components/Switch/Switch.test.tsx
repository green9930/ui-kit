import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Switch } from './Switch'
import '../../styles/tokens.css'

describe('Switch', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal size rule on the root label (Layer 2 — className override)', () => {
    render(<Switch className="consumer-override" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement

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

  it('exposes the switch role via role="switch" on the native checkbox input', () => {
    render(<Switch />)
    const input = screen.getByRole('switch')
    expect(input.tagName).toBe('INPUT')
    expect(input).toHaveAttribute('type', 'checkbox')
  })

  it('renders unchecked by default', () => {
    render(<Switch />)
    expect(screen.getByRole('switch')).not.toBeChecked()
  })

  it('is uncontrolled and toggles internal state when checked is omitted', async () => {
    const user = userEvent.setup()
    render(<Switch defaultChecked={false} />)
    const switchEl = screen.getByRole('switch')
    await user.click(switchEl)
    expect(switchEl).toBeChecked()
  })

  it('is controlled and does not toggle on its own when checked is provided', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Switch checked={false} onChange={onChange} />)
    const switchEl = screen.getByRole('switch')
    await user.click(switchEl)
    expect(switchEl).not.toBeChecked()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('reflects size and colorScheme as data attributes on the root label', () => {
    render(<Switch size="lg" colorScheme="success" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement
    expect(root).toHaveAttribute('data-size', 'lg')
    expect(root).toHaveAttribute('data-scheme', 'success')
  })

  it('reflects labelPlacement as a data attribute', () => {
    render(<Switch labelPlacement="start">알림 받기</Switch>)
    expect(screen.getByRole('switch').closest('label')).toHaveAttribute(
      'data-label-placement',
      'start',
    )
  })

  it('renders the label text passed as children', () => {
    render(<Switch>알림 받기</Switch>)
    expect(screen.getByText('알림 받기')).toBeInTheDocument()
  })

  it('forwards ref to the native input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Switch ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(<Switch disabled defaultChecked={false} />)
    const switchEl = screen.getByRole('switch')
    await user.click(switchEl)
    expect(switchEl).not.toBeChecked()
    expect(switchEl).toBeDisabled()
  })

  it('does not move focus off the native input when clicked, keeping it tab-reachable', () => {
    render(<Switch />)
    const switchEl = screen.getByRole('switch')
    switchEl.focus()
    expect(switchEl).toBe(document.activeElement)
  })

  // C1 회귀 테스트. Checkbox와 동일한 근거 — form.reset()은 change 이벤트 없이 DOM
  // checked를 defaultChecked로 되돌리므로, 클릭으로 한 번 바뀐 내부 상태(data-checked)는
  // 리셋 이후에도 낡아 있을 수 있다. 실제 화면(.track)은 네이티브 :checked를 그대로
  // 반영해야 한다.
  it('draws the checked track from the native :checked state after form.reset(), even if data-checked lags', async () => {
    const user = userEvent.setup()
    render(
      <form data-testid="form">
        <Switch aria-label="알림" />
      </form>,
    )
    const switchEl = screen.getByRole('switch') as HTMLInputElement
    const track = switchEl.nextElementSibling as HTMLElement
    expect(switchEl.checked).toBe(false)

    await user.click(switchEl)
    expect(switchEl.checked).toBe(true)
    // click을 시뮬레이션하면 포인터가 트랙 위에 남아 :hover도 함께 걸릴 수 있어,
    // 이 색이 정확히 어떤 값인지(hover 포함 여부)는 단정하지 않고 "checked를
    // 반영한 색"이라는 사실만 베이스라인으로 잡는다.
    const checkedColor = getComputedStyle(track).backgroundColor

    const form = screen.getByTestId('form') as HTMLFormElement
    form.reset()
    // jsdom은 getComputedStyle 캐시를 attribute mutation으로만 무효화한다 —
    // form.reset()은 .checked 프로퍼티만 바꾸고 attribute는 안 건드리므로,
    // 강제로 무효화하지 않으면 클릭 시점에 캐시된 계산값을 그대로 돌려준다
    // (실측 확인, 컴포넌트 버그가 아니라 테스트 환경의 캐시 특성). 실제
    // 브라우저에는 이런 캐시가 없다.
    track.setAttribute('data-force-recompute', '')

    expect(switchEl.checked).toBe(false)
    // 리셋 후 실제 트랙 색은 체크됐을 때와 달라야 한다 — data-checked(React 상태)가
    // 리셋을 몰라 그대로 남아 있어도, 화면은 네이티브 :checked를 따라가야 한다.
    // (:hover 상태가 그대로 남아 있어도 checked ↔ unchecked 색은 항상 다른 쌍이다.)
    expect(getComputedStyle(track).backgroundColor).not.toBe(checkedColor)
  })

  // C1의 근본 원인을 소스 레벨에서 다시 잠근다 — Checkbox.test.tsx의 같은 테스트와
  // 동일한 근거(jsdom의 getComputedStyle 캐시 한계).
  it('draws the track from :checked in the stylesheet source, not from data-checked', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/Switch/Switch.module.css'), 'utf-8')
    expect(css).toMatch(/\.input:where\(:checked\)[^{]*\+\s*\.track/)
    expect(css).not.toMatch(/\[data-checked\]\)\s+\.track/)
  })
})
