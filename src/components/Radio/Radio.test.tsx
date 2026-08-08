import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Radio } from './Radio'
import { findCssRule } from '../../../test-utils/findCssRule'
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

  // 리뷰 라운드 1 I2 회귀 테스트. Input.test.tsx와 동일한 근거.
  it('derives the visual invalid state from a bare aria-invalid prop, not just isInvalid (I2)', () => {
    render(<Radio aria-invalid="true" />)
    const radio = screen.getByRole('radio')
    expect(radio).toHaveAttribute('aria-invalid', 'true')
    expect(radio.closest('label')).toHaveAttribute('data-invalid', 'true')
  })

  it('does not treat aria-invalid="grammar"/"spelling" as the danger state, but preserves the value', () => {
    render(<Radio aria-invalid="grammar" />)
    const radio = screen.getByRole('radio')
    expect(radio).toHaveAttribute('aria-invalid', 'grammar')
    expect(radio.closest('label')).not.toHaveAttribute('data-invalid')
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
  //
  // 테스트 환경 한정 취약점: 이 테스트가 data-force-recompute 트릭 없이도 통과하는
  // 건 우연이다 — pro를 클릭하면 pro 쪽 label에 data-checked attribute가 새로
  // 생기고, jsdom은 getComputedStyle 캐시를 attribute mutation이 있으면 문서
  // 전역으로 무효화한다(실측 확인, Checkbox/Switch의 form.reset() 테스트 주석 참고).
  // 즉 이 테스트가 통과하는 이유의 일부는 "data-checked가 여전히 존재해서 jsdom
  // 캐시가 무효화된다"는 테스트 환경의 우연이다. 나중에 data-checked를 Radio에서
  // 완전히 빼면(예: best-effort 훅 자체를 없애기로 결정하면) 이 테스트는 실제
  // 동작이 바뀌지 않았는데도 jsdom 캐시 때문에 실패할 수 있다 — 그때는
  // Checkbox/Switch의 form.reset() 테스트처럼 강제 재계산 트릭을 추가해야 한다.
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

  // Checkbox와 같은 회귀. style이 rest를 타고 숨겨진 native input으로 가면 아무 경고
  // 없이 무시된다.
  it('applies style to the same element as className', () => {
    render(<Radio className="consumer-styled" style={{ marginBottom: '12px' }} />)
    const input = screen.getByRole('radio')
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
    render(<Radio name="plan" aria-label="베이직" />)
    const rule = findCssRule(screen.getByRole('radio').className, ':focus-visible')
    expect(rule?.style.outline).toContain('var(--uikit-focus-ring-width)')
  })
})
