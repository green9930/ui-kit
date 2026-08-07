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
    render(<ProgressBar value={50} />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  describe('determinate mode (value given)', () => {
    it('sets aria-valuenow/min/max', () => {
      render(<ProgressBar value={42} />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuenow', '42')
      expect(bar).toHaveAttribute('aria-valuemin', '0')
      expect(bar).toHaveAttribute('aria-valuemax', '100')
    })

    it('respects a custom max', () => {
      render(<ProgressBar value={3} max={5} />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuenow', '3')
      expect(bar).toHaveAttribute('aria-valuemax', '5')
    })

    it('clamps value to [0, max] so it never announces an impossible percentage', () => {
      const { rerender } = render(<ProgressBar value={-10} />)
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

      rerender(<ProgressBar value={999} />)
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    })

    it('is not marked aria-busy or data-indeterminate', () => {
      render(<ProgressBar value={50} />)
      const bar = screen.getByRole('progressbar')
      expect(bar).not.toHaveAttribute('aria-busy')
      expect(bar).not.toHaveAttribute('data-indeterminate')
    })

    it('sizes the fill width from value/max as a percentage', () => {
      render(<ProgressBar value={25} max={50} data-testid="bar" />)
      const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
      const fill = track.querySelector('div')
      expect(fill).toHaveStyle({ width: '50%' })
    })
  })

  describe('indeterminate mode (value omitted)', () => {
    // 이 테스트가 이 컴포넌트의 핵심 회귀 방지 지점이다 — aria-valuenow를 0 같은
    // 값으로 채워 넣으면 "0% 완료"라는 거짓 진행률을 스크린리더가 그대로 읽는다.
    it('never renders aria-valuenow', () => {
      render(<ProgressBar />)
      expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow')
    })

    it('keeps aria-valuemin/aria-valuemax as the scale even without a current reading', () => {
      render(<ProgressBar max={100} />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuemin', '0')
      expect(bar).toHaveAttribute('aria-valuemax', '100')
    })

    it('marks aria-busy and data-indeterminate', () => {
      render(<ProgressBar />)
      const bar = screen.getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-busy', 'true')
      expect(bar).toHaveAttribute('data-indeterminate', 'true')
    })

    it('does not set an inline width on the fill (CSS animation drives it instead)', () => {
      render(<ProgressBar data-testid="bar" />)
      const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
      const fill = track.querySelector('div') as HTMLElement
      expect(fill.style.width).toBe('')
    })
  })

  it('sets aria-label from the label prop without rendering it visibly', () => {
    render(<ProgressBar value={50} label="업로드 진행률" />)
    const bar = screen.getByRole('progressbar', { name: '업로드 진행률' })
    expect(bar).toBeInTheDocument()
    expect(screen.queryByText('업로드 진행률')).not.toBeInTheDocument()
  })

  describe('showValue', () => {
    it('renders the rounded percentage as visible text, hidden from assistive tech', () => {
      render(<ProgressBar value={33} showValue />)
      const value = screen.getByText('33%')
      expect(value).toHaveAttribute('aria-hidden', 'true')
    })

    // aria-valuenow가 이미 같은 정보를 전달하므로, 화면 텍스트까지 노출하면 Avatar가
    // 겪은 이중 발화가 재현된다 — 그래서 위에서 aria-hidden이어야 한다.
    it('does not duplicate the value into the accessible name', () => {
      render(<ProgressBar value={33} showValue label="진행률" />)
      expect(screen.getByRole('progressbar', { name: '진행률' })).toBeInTheDocument()
    })

    it('renders nothing for showValue while indeterminate (there is no percentage to show)', () => {
      render(<ProgressBar showValue data-testid="bar" />)
      const bar = screen.getByTestId('bar')
      // 구조상 값 텍스트는 track과 형제인 두 번째 자식으로만 나타난다 — indeterminate에서는
      // track 하나만 남아야 한다.
      expect(bar.children).toHaveLength(1)
    })
  })

  it('defaults to size md and colorScheme primary', () => {
    render(<ProgressBar value={50} data-testid="bar" />)
    const bar = screen.getByTestId('bar')
    expect(bar).toHaveAttribute('data-size', 'md')
    expect(bar).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects size and colorScheme in data attributes', () => {
    render(<ProgressBar value={50} size="lg" colorScheme="success" data-testid="bar" />)
    const bar = screen.getByTestId('bar')
    expect(bar).toHaveAttribute('data-size', 'lg')
    expect(bar).toHaveAttribute('data-scheme', 'success')
  })

  it('maps each size to its own track height token', () => {
    const { rerender } = render(<ProgressBar value={50} size="sm" data-testid="bar" />)
    let track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    expect(getComputedStyle(track).height).toBe('var(--uikit-progress-height-sm)')

    rerender(<ProgressBar value={50} size="lg" data-testid="bar" />)
    track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    expect(getComputedStyle(track).height).toBe('var(--uikit-progress-height-lg)')
  })

  // plan.md 스킴 슬롯 매핑: 채움은 solid-bg, 트랙은 시맨틱 --uikit-color-border.
  it('reads solid-bg for the fill and the border alias for the track', () => {
    render(<ProgressBar value={50} colorScheme="danger" data-testid="bar" />)
    const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    const fill = track.querySelector('div') as HTMLElement
    expect(getComputedStyle(track).backgroundColor).toBe('var(--uikit-color-border)')
    expect(getComputedStyle(fill).backgroundColor).toBe('var(--uikit-scheme-solid-bg)')
  })

  it('drives the indeterminate sweep from --uikit-duration-spin', () => {
    render(<ProgressBar data-testid="bar" />)
    const track = screen.getByTestId('bar').querySelector('div') as HTMLElement
    const fill = track.querySelector('div') as HTMLElement
    expect(getComputedStyle(fill).animationDuration).toBe('var(--uikit-duration-spin)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<ProgressBar value={50} className="consumer-override" data-testid="bar" />)
    const bar = screen.getByTestId('bar')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 111px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(bar).width).toBe('111px')
  })

  it('forwards ref to the root div', () => {
    const ref = createRef<HTMLDivElement>()
    render(<ProgressBar value={50} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<ProgressBar value={50} className="extra" data-testid="bar" />)
    expect(screen.getByTestId('bar').className).toMatch(/\bextra$/)
  })
})
