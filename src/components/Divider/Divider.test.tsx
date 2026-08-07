import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Divider } from './Divider'
import '../../styles/tokens.css'

describe('Divider', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  describe('without a label (plain separator)', () => {
    it('exposes role=separator', () => {
      render(<Divider />)
      expect(screen.getByRole('separator')).toBeInTheDocument()
    })

    it('defaults to horizontal / solid', () => {
      render(<Divider data-testid="divider" />)
      const divider = screen.getByTestId('divider')
      expect(divider).toHaveAttribute('data-orientation', 'horizontal')
      expect(divider).toHaveAttribute('data-variant', 'solid')
    })

    it('does not set aria-orientation for the default horizontal case', () => {
      render(<Divider />)
      expect(screen.getByRole('separator')).not.toHaveAttribute('aria-orientation')
    })

    it('sets aria-orientation="vertical" when vertical', () => {
      render(<Divider orientation="vertical" />)
      expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical')
    })

    it('renders no content (a pure structural line)', () => {
      render(<Divider data-testid="divider" />)
      expect(screen.getByTestId('divider')).toBeEmptyDOMElement()
    })

    it('reflects variant in a data attribute', () => {
      render(<Divider data-testid="divider" variant="dashed" />)
      expect(screen.getByTestId('divider')).toHaveAttribute('data-variant', 'dashed')
    })
  })

  // 리뷰 라운드 1 Important 2 — separator는 Name From: author라서 aria-label/
  // aria-labelledby가 정식 경로다. role을 떼는 이전 접근은 구획 경계 자체를
  // 접근성 트리에서 지워버렸다.
  describe('with a label', () => {
    it('keeps role=separator even with a label', () => {
      render(<Divider label="OR" />)
      expect(screen.getByRole('separator')).toBeInTheDocument()
    })

    it('exposes the string label as the separator\'s accessible name via aria-label', () => {
      render(<Divider label="OR" />)
      const separator = screen.getByRole('separator', { name: 'OR' })
      expect(separator).toHaveAttribute('aria-label', 'OR')
      expect(separator).not.toHaveAttribute('aria-labelledby')
    })

    it('exposes a ReactNode label via aria-labelledby pointing at the rendered span', () => {
      render(<Divider label={<strong>OR</strong>} data-testid="divider" />)
      const separator = screen.getByTestId('divider')
      const labelledby = separator.getAttribute('aria-labelledby')
      expect(labelledby).toBeTruthy()
      expect(separator).not.toHaveAttribute('aria-label')
      expect(document.getElementById(labelledby as string)?.textContent).toBe('OR')
    })

    it('renders the label visibly (still findable by text) while marking it aria-hidden', () => {
      render(<Divider label="OR" />)
      const label = screen.getByText('OR')
      expect(label).toHaveAttribute('aria-hidden', 'true')
    })

    it('hides the two decorative line segments from assistive tech', () => {
      render(<Divider label="OR" data-testid="divider" />)
      const divider = screen.getByTestId('divider')
      const hiddenSpans = divider.querySelectorAll('[aria-hidden="true"]')
      // 장식용 선 2개 + 라벨 span 1개(위 테스트에서 확인) = 3개.
      expect(hiddenSpans).toHaveLength(3)
    })

    // aria-label이 항상 콘텐츠보다 이기고 separator는 애초에 name-from-content 대상이
    // 아니므로, "이름이 label과 같다"만 보면 aria-hidden을 지워도 여전히 통과하는
    // 눈속임 체크가 된다(리뷰 라운드 1 M9). 그래서 accname이 정확히 하나의 값으로
    // 수렴하는지(중복/모호함 없이)까지 확인한다.
    it('resolves to exactly one separator with that accessible name (no ambiguous double id/reference)', () => {
      render(<Divider label="OR" />)
      expect(screen.getAllByRole('separator', { name: 'OR' })).toHaveLength(1)
    })

    // 리뷰 라운드 1 Important 3 — 이전에는 vertical + label을 조용히 지웠다. 이제는
    // 두 orientation 모두 렌더한다.
    it('renders the label for vertical orientation too, instead of silently discarding it', () => {
      render(<Divider label="OR" orientation="vertical" data-testid="divider" />)
      expect(screen.getByText('OR')).toBeInTheDocument()
      const separator = screen.getByTestId('divider')
      expect(separator).toHaveAttribute('data-orientation', 'vertical')
      expect(separator).toHaveAttribute('aria-orientation', 'vertical')
    })
  })

  it('lets a consumer class win over the internal orientation rule (Layer 2 — className override)', () => {
    render(<Divider className="consumer-override" data-testid="divider" />)
    const divider = screen.getByTestId('divider')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 42px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(divider).height).toBe('42px')
  })

  it('forwards ref to the root div', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Divider ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Divider className="extra" data-testid="divider" />)
    expect(screen.getByTestId('divider').className).toMatch(/\bextra$/)
  })

  it('spreads native props', () => {
    render(<Divider data-testid="divider" aria-describedby="hint" />)
    expect(screen.getByTestId('divider')).toHaveAttribute('aria-describedby', 'hint')
  })
})
