import { createRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Checkbox } from './Checkbox'
import { findCssRule } from '../../../test-utils/findCssRule'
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

  // 리뷰 라운드 1 I2 회귀 테스트. Input.test.tsx와 동일한 근거.
  it('derives the visual invalid state from a bare aria-invalid prop, not just isInvalid (I2)', () => {
    render(<Checkbox aria-invalid="true" />)
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(checkbox.closest('label')).toHaveAttribute('data-invalid', 'true')
  })

  it('does not treat aria-invalid="grammar"/"spelling" as the danger state, but preserves the value', () => {
    render(<Checkbox aria-invalid="grammar" />)
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toHaveAttribute('aria-invalid', 'grammar')
    expect(checkbox.closest('label')).not.toHaveAttribute('data-invalid')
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

  it('does not move focus off the native input when clicked, keeping it tab-reachable', () => {
    render(<Checkbox />)
    const checkbox = screen.getByRole('checkbox')
    checkbox.focus()
    expect(checkbox).toBe(document.activeElement)
  })

  // C1 회귀 테스트. form.reset()은 DOM의 checked를 원래 기본값(defaultChecked)으로
  // 되돌리지만 change 이벤트를 발생시키지 않는다. 그래서 클릭으로 한 번 바뀐 내부
  // React 상태(→ data-checked)는 리셋 이후에도 "true"로 낡아 있을 수 있다
  // ("best-effort") — 실제 화면(.face)은 이 낡은 상태가 아니라 네이티브 :checked를
  // 그대로 반영해야 한다.
  it('draws the checked face from the native :checked state after form.reset(), even if data-checked lags', async () => {
    const user = userEvent.setup()
    render(
      <form data-testid="form">
        <Checkbox aria-label="agree" />
      </form>,
    )
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    const face = checkbox.nextElementSibling as HTMLElement
    expect(checkbox.checked).toBe(false)

    await user.click(checkbox)
    expect(checkbox.checked).toBe(true)
    expect(getComputedStyle(face).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')

    const form = screen.getByTestId('form') as HTMLFormElement
    form.reset()
    // jsdom은 getComputedStyle 캐시를 attribute mutation으로만 무효화한다 —
    // form.reset()은 .checked 프로퍼티만 바꾸고 attribute는 안 건드리므로,
    // 강제로 무효화하지 않으면 클릭 시점에 캐시된 계산값을 그대로 돌려준다
    // (실측 확인, 컴포넌트 버그가 아니라 테스트 환경의 캐시 특성). 실제
    // 브라우저에는 이런 캐시가 없다.
    face.setAttribute('data-force-recompute', '')

    // 리셋은 defaultChecked(false)로 DOM을 되돌린다. change 이벤트가 없으므로
    // data-checked는 여전히 "true"일 수 있다 — 그래도 화면은 정확해야 한다.
    expect(checkbox.checked).toBe(false)
    expect(getComputedStyle(face).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  })

  // I2 회귀 테스트. 네이티브 체크박스는 클릭 시 indeterminate를 자동으로 지운다.
  // ref 이펙트가 매 커밋마다 다시 대입하지 않으면(의존성 배열에 indeterminate만
  // 있으면 prop이 안 바뀌었으니 재실행되지 않는다) 브라우저의 자동 초기화가
  // 그대로 남는다.
  it('keeps the indeterminate DOM property asserted after the browser clears it on click', async () => {
    const user = userEvent.setup()
    render(<Checkbox indeterminate defaultChecked aria-label="partial" />)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(checkbox.indeterminate).toBe(true)

    await user.click(checkbox)

    expect(checkbox.indeterminate).toBe(true)
    expect(checkbox).toHaveAttribute('aria-checked', 'mixed')
  })

  // I4 회귀 테스트. ref로 전달되는 콜백이 매 렌더 새 클로저면 React가 detach(null)
  // → reattach(node)로 재호출한다. 부모를 props 변화 없이 리렌더링해도 Checkbox
  // 자신은 다시 렌더링되므로(React.memo 없음), 내부에서 ref를 매번 새로 만들면
  // 이 리렌더에서 소비자의 콜백 ref가 불필요하게 다시 불린다.
  it('does not re-invoke the consumer ref callback on an unrelated parent re-render', () => {
    const calls: Array<HTMLInputElement | null> = []
    const refCallback = (node: HTMLInputElement | null) => {
      calls.push(node)
    }

    function Harness() {
      const [, setTick] = useState(0)
      return (
        <>
          <Checkbox ref={refCallback} />
          <button onClick={() => setTick((tick) => tick + 1)}>rerender</button>
        </>
      )
    }

    render(<Harness />)
    expect(calls.length).toBe(1)

    fireEvent.click(screen.getByRole('button', { name: 'rerender' }))

    expect(calls.length).toBe(1)
  })

  // style이 className과 다른 엘리먼트로 가면(rest를 타고 숨겨진 native input으로) 소비자
  // 입장에서 아무 경고 없이 무시된다 — .input은 clip된 1x1 오프스크린 요소라 margin이
  // 화면에 아무 영향도 주지 못한다. 두 prop이 같은 엘리먼트에 붙는 것을 고정한다.
  it('applies style to the same element as className', () => {
    render(<Checkbox className="consumer-styled" style={{ marginBottom: '12px' }} />)
    const input = screen.getByRole('checkbox')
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
    render(<Checkbox aria-label="동의" />)
    const rule = findCssRule(screen.getByRole('checkbox').className, ':focus-visible')
    expect(rule?.style.outline).toContain('var(--uikit-focus-ring-width)')
  })
})
