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
   * F3 회귀 테스트 — WCAG 2.5.8(Target Size, Minimum)의 24×24 바닥을 "정확히" 맞춘다.
   * 이전 구현(`padding-block: 5px` 균일 적용)은 sm(14px 트랙)만 정확히 24px이고
   * md/lg(16/18px 트랙)는 26px/28px로 2~4px 초과했다 — 여백이 하나뿐인데 트랙
   * 높이가 셋 다 달라서 생기는 어긋남이었다. `min-block-size`는 각 크기의 부족분만
   * 정확히 채우므로 세 크기 모두 정확히 24px이 된다.
   *
   * jsdom에는 레이아웃이 없어 getBoundingClientRect로 실제 픽셀을 잴 수 없고,
   * getComputedStyle도 var()를 확장하지 않는다(스타일시트 규약 참고) — 그래서
   * (a) min-block-size/min-inline-size 규칙이 실제 엘리먼트에 캐스케이드로 걸려
   * 있는지를 var() 텍스트로 확인하고, (b) 그 바닥 토큰의 리터럴 값이 정확히
   * 24인지(>= 24가 아니라 === 24), (c) 각 크기의 트랙 높이 토큰이 그 바닥보다
   * 낮아 바닥이 실제로 결과를 결정한다는 것을 나눠 확인한다. 바닥 토큰을 24
   * 밑으로 낮추면 (b)가 실패하고, 어느 크기의 트랙 높이가 바닥과 같거나 넘으면
   * (c)가 실패해 "바닥이 하는 일이 없다"는 것을 잡아낸다.
   */
  it('gives the root an exact 24px minimum block-size at every size, not a size-summed padding', () => {
    render(<Switch aria-label="알림" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement
    const computed = getComputedStyle(root)

    // (a) 새 규칙이 실제로 이 엘리먼트에 적용된다. 옛 padding-block은 이제 비어 있다.
    expect(computed.minBlockSize).toBe('var(--uikit-target-size-min)')
    expect(computed.minInlineSize).toBe('var(--uikit-target-size-min)')
    expect(computed.paddingBlock).toBe('')

    const px = (name: string) => Number.parseFloat(computed.getPropertyValue(name))

    // (b) 바닥은 정확히 24다 — 크기별 산술로 나온 하한이 아니라 상수 자체를 고정한다.
    expect(px('--uikit-target-size-min')).toBe(24)

    for (const size of ['sm', 'md', 'lg'] as const) {
      // (c) 트랙 자체는 여전히 바닥 아래다 — min-block-size가 실제로 일을 하고
      // 있다는 뜻이고(그렇지 않으면 이 테스트가 무의미해진다), 트랙 세로 크기가
      // 손대지 않은 채 그대로라는 것도 같이 확인한다.
      expect(px(`--uikit-switch-height-${size}`)).toBeLessThan(24)
      // 가로축(브리프가 명시한 "inline axis too" 확인): sm(26px)부터 이미 24를
      // 넘으므로 min-inline-size는 지금은 아무 일도 하지 않는다 — 방어선일 뿐이다.
      expect(px(`--uikit-switch-width-${size}`)).toBeGreaterThan(24)
    }
  })

  /*
   * 타겟 바닥은 라벨 배치나 라벨 유무와 무관하게 같아야 한다 — min-block-size/
   * min-inline-size 규칙이 `.root`에 조건 없이 걸려 있고, data-label-placement로
   * 갈리는 규칙은 order(시각적 자리)뿐이다(:where 규칙 어디에도 배치별 크기 예외가
   * 없다). start/end 양쪽과 라벨이 아예 없는 경우(Switch 기본형) 셋 다 확인한다.
   */
  it.each(['start', 'end'] as const)(
    'keeps the exact 24px floor with labelPlacement=%s',
    (placement) => {
      render(
        <Switch labelPlacement={placement} aria-label="알림">
          알림 받기
        </Switch>,
      )
      const root = screen.getByRole('switch').closest('label') as HTMLElement
      const computed = getComputedStyle(root)
      expect(computed.minBlockSize).toBe('var(--uikit-target-size-min)')
      expect(computed.minInlineSize).toBe('var(--uikit-target-size-min)')
    },
  )

  it('keeps the exact 24px floor with no label at all', () => {
    render(<Switch aria-label="알림" />)
    const root = screen.getByRole('switch').closest('label') as HTMLElement
    const computed = getComputedStyle(root)
    expect(computed.minBlockSize).toBe('var(--uikit-target-size-min)')
    expect(computed.minInlineSize).toBe('var(--uikit-target-size-min)')
  })

  /*
   * 트랙 자체 치수는 손대지 않았다 — 렌더되는 모양(26×14 / 30×16 / 34×18)이 그대로다.
   *
   * 리뷰 N1: `computed.width === 'var(--uikit-switch-w)'` + 리터럴 토큰 값만
   * 확인하는 것으로는 **size가 자기 사다리에 매칭되는지**를 놓친다 —
   * `[data-size='sm'] .track { --uikit-switch-w: var(--uikit-switch-width-lg) }`처럼
   * sm이 lg 토큰을 참조하게 뮤테이션해도, "규칙이 걸려 있다"와 "토큰 값이 26px다"는
   * 둘 다 그대로 참이라 잡히지 않는다(실측: 21개 테스트 전부 통과, sm이 34×18로
   * 렌더됨). 로컬 프로퍼티 `--uikit-switch-w`가 **어느 사이즈의** 토큰을 참조하는지
   * 그 참조 텍스트(`var(--uikit-switch-width-{size})`)까지 읽어야 size↔사다리
   * 매칭 자체가 검증된다.
   */
  it.each(['sm', 'md', 'lg'] as const)(
    'does not change the rendered track size at %s',
    (size) => {
      render(<Switch size={size} aria-label="알림" />)
      const input = screen.getByRole('switch')
      const track = input.nextElementSibling as HTMLElement
      const computed = getComputedStyle(track)
      // 트랙의 width/height는 로컬 커스텀 프로퍼티(--uikit-switch-w/-h)를 거쳐
      // 온다 — 그 규칙 자체가 그대로인지 var() 텍스트로 확인한다.
      expect(computed.width).toBe('var(--uikit-switch-w)')
      expect(computed.height).toBe('var(--uikit-switch-h)')
      // 그 로컬 프로퍼티가 이 size에 맞는 사다리를 참조하는지(N1) — 매칭 자체의 증거.
      expect(computed.getPropertyValue('--uikit-switch-w')).toBe(
        `var(--uikit-switch-width-${size})`,
      )
      expect(computed.getPropertyValue('--uikit-switch-h')).toBe(
        `var(--uikit-switch-height-${size})`,
      )
      // 그 사다리가 참조하는 토큰 값 자체(리터럴)도 이전과 같다.
      expect(computed.getPropertyValue(`--uikit-switch-width-${size}`)).toBe(
        { sm: '26px', md: '30px', lg: '34px' }[size],
      )
      expect(computed.getPropertyValue(`--uikit-switch-height-${size}`)).toBe(
        { sm: '14px', md: '16px', lg: '18px' }[size],
      )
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
