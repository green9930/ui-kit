import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ProgressBar } from './ProgressBar'
import '../../styles/tokens.css'

describe('ProgressBar', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders role=progressbar', () => {
    render(<ProgressBar value={50} aria-label="진행률" />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  // 리뷰 라운드 1 Important 1 — role="progressbar"는 Accessible Name Required 역할이라
  // 이름이 없으면(옵셔널이던 시절의 <ProgressBar value={50} />) axe aria-progressbar-name
  // 위반이 된다. 이제 aria-label은 타입에서 필수이므로 "이름 없이 렌더된다"는 런타임
  // 시나리오 자체가 성립하지 않는다 — 그 사실을 이름이 항상 존재한다는 assertion으로 고정한다.
  it('always exposes an accessible name via the now-required aria-label prop', () => {
    render(<ProgressBar value={50} aria-label="업로드 진행률" />)
    expect(screen.getByRole('progressbar', { name: '업로드 진행률' })).toBeInTheDocument()
  })

  describe('determinate mode (value given)', () => {
    it('sets aria-valuenow/min/max', () => {
      render(<ProgressBar value={42} aria-label="진행률" />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuenow', '42')
      expect(bar).toHaveAttribute('aria-valuemin', '0')
      expect(bar).toHaveAttribute('aria-valuemax', '100')
    })

    it('respects a custom max', () => {
      render(<ProgressBar value={3} max={5} aria-label="진행률" />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuenow', '3')
      expect(bar).toHaveAttribute('aria-valuemax', '5')
    })

    it('clamps value to [0, max] so it never announces an impossible percentage', () => {
      const { rerender } = render(<ProgressBar value={-10} aria-label="진행률" />)
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

      rerender(<ProgressBar value={999} aria-label="진행률" />)
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    })

    it('is not marked aria-busy or data-indeterminate', () => {
      render(<ProgressBar value={50} aria-label="진행률" />)
      const bar = screen.getByRole('progressbar')
      expect(bar).not.toHaveAttribute('aria-busy')
      expect(bar).not.toHaveAttribute('data-indeterminate')
    })

    it('sizes the fill width from value/max as a percentage', () => {
      render(<ProgressBar value={25} max={50} aria-label="진행률" data-testid="bar" />)
      const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
      const fill = track.querySelector('div')
      expect(fill).toHaveStyle({ width: '50%' })
    })

    // 리뷰 라운드 1 M10 — max<=0을 그대로 나누면 NaN%/음수 폭이 나온다. 0과 음수 둘 다
    // 기본값(100)으로 되돌아가는지, 그리고 aria-valuemax도 화면에 그리는 척도와
    // 어긋나지 않고 같은 값을 말하는지 확인한다.
    it('falls back to the default max when max is 0 or negative, guarding the divisor', () => {
      const { rerender } = render(<ProgressBar value={50} max={0} aria-label="진행률" data-testid="bar" />)
      let bar = screen.getByTestId('bar')
      expect(bar).toHaveAttribute('aria-valuemax', '100')
      let track = bar.querySelector('div') as HTMLElement
      let fill = track.querySelector('div') as HTMLElement
      expect(fill.style.width).toBe('50%')

      rerender(<ProgressBar value={50} max={-5} aria-label="진행률" data-testid="bar" />)
      bar = screen.getByTestId('bar')
      expect(bar).toHaveAttribute('aria-valuemax', '100')
      track = bar.querySelector('div') as HTMLElement
      fill = track.querySelector('div') as HTMLElement
      expect(fill.style.width).toBe('50%')
      expect(fill.style.width).not.toBe('NaN%')
    })
  })

  describe('indeterminate mode (value omitted)', () => {
    // 이 테스트가 이 컴포넌트의 핵심 회귀 방지 지점이다 — aria-valuenow를 0 같은
    // 값으로 채워 넣으면 "0% 완료"라는 거짓 진행률을 스크린리더가 그대로 읽는다.
    it('never renders aria-valuenow', () => {
      render(<ProgressBar aria-label="진행률" />)
      expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow')
    })

    it('keeps aria-valuemin/aria-valuemax as the scale even without a current reading', () => {
      render(<ProgressBar max={100} aria-label="진행률" />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuemin', '0')
      expect(bar).toHaveAttribute('aria-valuemax', '100')
    })

    it('marks aria-busy and data-indeterminate', () => {
      render(<ProgressBar aria-label="진행률" />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-busy', 'true')
      expect(bar).toHaveAttribute('data-indeterminate', 'true')
    })

    it('does not set an inline width on the fill (CSS animation drives it instead)', () => {
      render(<ProgressBar aria-label="진행률" data-testid="bar" />)
      const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
      const fill = track.querySelector('div') as HTMLElement
      expect(fill.style.width).toBe('')
    })
  })

  it('sets the accessible name from aria-label without rendering it visibly', () => {
    render(<ProgressBar value={50} aria-label="업로드 진행률" />)
    const bar = screen.getByRole('progressbar', { name: '업로드 진행률' })
    expect(bar).toBeInTheDocument()
    expect(screen.queryByText('업로드 진행률')).not.toBeInTheDocument()
  })

  describe('showValue', () => {
    // 이 테스트가 이중 발화를 실제로 막는 지점이다 — aria-hidden이 빠지면 스크린
    // 리더가 aria-valuenow(33)와 이 텍스트 노드("33%")를 둘 다 읽는다.
    it('renders the rounded percentage as visible text, hidden from assistive tech', () => {
      render(<ProgressBar value={33} showValue aria-label="진행률" />)
      const value = screen.getByText('33%')
      expect(value).toHaveAttribute('aria-hidden', 'true')
    })

    it('renders nothing for showValue while indeterminate (there is no percentage to show)', () => {
      render(<ProgressBar showValue aria-label="진행률" data-testid="bar" />)
      const bar = screen.getByTestId('bar')
      // 구조상 값 텍스트는 track과 형제인 두 번째 자식으로만 나타난다 — indeterminate에서는
      // track 하나만 남아야 한다.
      expect(bar.children).toHaveLength(1)
    })
  })

  it('defaults to size md and colorScheme primary', () => {
    render(<ProgressBar value={50} aria-label="진행률" data-testid="bar" />)
    const bar = screen.getByTestId('bar')
    expect(bar).toHaveAttribute('data-size', 'md')
    expect(bar).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects size and colorScheme in data attributes', () => {
    render(
      <ProgressBar value={50} size="lg" colorScheme="success" aria-label="진행률" data-testid="bar" />,
    )
    const bar = screen.getByTestId('bar')
    expect(bar).toHaveAttribute('data-size', 'lg')
    expect(bar).toHaveAttribute('data-scheme', 'success')
  })

  it('maps each size to its own track height token', () => {
    const { rerender } = render(
      <ProgressBar value={50} size="sm" aria-label="진행률" data-testid="bar" />,
    )
    let track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    expect(getComputedStyle(track).height).toBe('var(--uikit-progress-height-sm)')

    rerender(<ProgressBar value={50} size="lg" aria-label="진행률" data-testid="bar" />)
    track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    expect(getComputedStyle(track).height).toBe('var(--uikit-progress-height-lg)')
  })

  // plan.md 스킴 슬롯 매핑: 채움은 solid-bg, 트랙은 시맨틱 --uikit-color-border.
  it('reads solid-bg for the fill and the border alias for the track', () => {
    render(<ProgressBar value={50} colorScheme="danger" aria-label="진행률" data-testid="bar" />)
    const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    const fill = track.querySelector('div') as HTMLElement
    expect(getComputedStyle(track).backgroundColor).toBe('var(--uikit-color-border)')
    expect(getComputedStyle(fill).backgroundColor).toBe('var(--uikit-scheme-solid-bg)')
  })

  it('drives the indeterminate sweep from --uikit-duration-spin', () => {
    render(<ProgressBar aria-label="진행률" data-testid="bar" />)
    const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    const fill = track.querySelector('div') as HTMLElement
    expect(getComputedStyle(fill).animationDuration).toBe('var(--uikit-duration-spin)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<ProgressBar value={50} aria-label="진행률" className="consumer-override" data-testid="bar" />)
    const bar = screen.getByTestId('bar')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 111px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(bar).width).toBe('111px')
  })

  it('forwards ref to the root div', () => {
    const ref = createRef<HTMLDivElement>()
    render(<ProgressBar value={50} aria-label="진행률" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<ProgressBar value={50} aria-label="진행률" className="extra" data-testid="bar" />)
    expect(screen.getByTestId('bar').className).toMatch(/\bextra$/)
  })
})
