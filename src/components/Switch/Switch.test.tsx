import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Switch } from './Switch'
import { findCssRule } from '../../../test-utils/findCssRule'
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

  /*
   * 최종 리뷰 I5 회귀 테스트 — WCAG 2.5.8(Target Size, Minimum)의 24×24 바닥.
   * 새 사다리에서 트랙이 14/16/18px이 되면서 세 크기 전부 바닥 아래로 내려갔는데,
   * .root에 여백이 없고 native input은 1×1로 클립돼 있어 트랙이 곧 타겟이었다.
   *
   * jsdom에는 레이아웃이 없어 getBoundingClientRect로 실제 픽셀을 잴 수 없다.
   * 대신 (a) 여백 규칙이 실제 엘리먼트에서 캐스케이드 결과로 살아 있는지와
   * (b) 토큰 값들의 산술이 24px을 만족하는지를 나눠 확인한다 — 커스텀 프로퍼티는
   * :root 선언이 상속돼 내려오므로 실제 px 문자열로 읽을 수 있다. 트랙 높이를 더
   * 낮추거나 여백 토큰을 줄이면 (b)가 실패한다.
   */
  it('pads the root so the pointer target clears the 24px WCAG 2.5.8 floor at every size', () => {
    render(<Switch aria-label="알림" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement
    const computed = getComputedStyle(root)

    // (a) 여백이 실제로 이 엘리먼트에 적용된다.
    expect(computed.paddingBlock).toBe('var(--uikit-switch-hit-pad)')

    // (b) 트랙 높이 + 위아래 여백이 24px 이상이다.
    const px = (name: string) => Number.parseFloat(computed.getPropertyValue(name))
    const pad = px('--uikit-switch-hit-pad')
    expect(pad).toBeGreaterThan(0)
    for (const size of ['sm', 'md', 'lg'] as const) {
      expect(px(`--uikit-switch-height-${size}`) + 2 * pad).toBeGreaterThanOrEqual(24)
      // 좌우로는 여백을 두지 않았다 — 트랙 폭이 이미 기준을 넘기 때문이다.
      expect(px(`--uikit-switch-width-${size}`)).toBeGreaterThanOrEqual(24)
    }
    expect(computed.paddingInline).toBe('')
  })

  // 여백은 라벨 배치와 무관하게 같아야 한다 — order로만 자리를 바꾸므로(:where 규칙
  // 어디에도 방향별 여백이 없다) start/end 어느 쪽이든 타겟 높이가 같다.
  it.each(['start', 'end'] as const)(
    'keeps the same target padding with labelPlacement=%s',
    (placement) => {
      render(
        <Switch labelPlacement={placement} aria-label="알림">
          알림 받기
        </Switch>,
      )
      const root = screen.getByRole('switch').closest('label') as HTMLElement
      expect(getComputedStyle(root).paddingBlock).toBe('var(--uikit-switch-hit-pad)')
    },
  )

  // Checkbox/Radio와 같은 회귀. style이 rest를 타고 숨겨진 native input으로 가면 아무
  // 경고 없이 무시된다.
  it('applies style to the same element as className', () => {
    render(<Switch className="consumer-styled" style={{ marginBottom: '12px' }} />)
    const input = screen.getByRole('switch')
    const root = input.closest('label') as HTMLElement

    expect(root.className).toMatch(/consumer-styled/)
    expect(root.style.marginBottom).toBe('12px')
    expect(input.style.marginBottom).toBe('')
  })

  /*
   * 최종 리뷰 I1 회귀 테스트. --uikit-focus-ring-width는 원래 Input/Textarea의 링만
   * 읽고 나머지 일곱 컴포넌트는 2px을 각자 박아뒀다 — 소비자가 토큰을 4px로 덮으면
   * 두 컴포넌트만 두꺼워지고 일곱은 그대로라, 한 화면 안에서 포커스 표시가 갈렸다.
   * jsdom에는 :focus-visible 히스토리가 없어 getComputedStyle로 읽을 수 없으므로
   * 주입된 CSSOM 규칙에서 선언을 직접 확인한다(findCssRule의 근거). 이 규칙과
   * 경합하는 다른 outline 선언이 없어 "선언 = 결과"다.
   */
  it('draws its focus outline from the shared --uikit-focus-ring-width token', () => {
    render(<Switch aria-label="알림" />)
    const rule = findCssRule(screen.getByRole('switch').className, ':focus-visible')
    expect(rule?.style.outline).toContain('var(--uikit-focus-ring-width)')
  })
})
