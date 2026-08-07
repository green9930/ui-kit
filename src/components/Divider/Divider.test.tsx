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

  describe('with a label', () => {
    // ARIA separator는 name-from-content 대상이 아니고 텍스트를 담는 용도가 아니다
    // (Divider.tsx 주석 참고) — label이 있으면 role=separator를 아예 씌우지 않는다.
    it('does not expose role=separator once a label is given', () => {
      render(<Divider label="OR" />)
      expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    })

    it('renders the label as plain, normally-exposed text', () => {
      render(<Divider label="OR" />)
      expect(screen.getByText('OR')).toBeInTheDocument()
    })

    it('hides the two decorative line segments from assistive tech', () => {
      render(<Divider label="OR" data-testid="divider" />)
      const divider = screen.getByTestId('divider')
      const hiddenSpans = divider.querySelectorAll('[aria-hidden="true"]')
      expect(hiddenSpans).toHaveLength(2)
    })

    it('does not double-expose the label (it is not also read as a separator name)', () => {
      render(<Divider label="OR" />)
      // separator 자체가 없으니 accessible name 계산 대상도 없다 — 텍스트 하나만 존재한다.
      expect(screen.getAllByText('OR')).toHaveLength(1)
    })

    // vertical + label은 지원하지 않는다(Divider.tsx 주석) — label을 없었던 것처럼
    // 무시하고 순수 구분선으로 되돌아간다.
    it('ignores label when orientation is vertical, falling back to a plain separator', () => {
      render(<Divider label="OR" orientation="vertical" />)
      expect(screen.queryByText('OR')).not.toBeInTheDocument()
      expect(screen.getByRole('separator')).toBeInTheDocument()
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
