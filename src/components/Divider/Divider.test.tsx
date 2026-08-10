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

    // 리뷰 라운드 2 N4 — 이전에는 aria-labelledby 속성 배선(대상 id, 그 텍스트)만
    // 확인했지, 숨겨진 서브트리를 가로질러 accname을 실제로 계산해내는지는 아무
    // assertion도 걷지 않았다. hidden-node traversal에 실제로 의존하는 유일한 분기가
    // 바로 이 ReactNode 경로라, getByRole의 name 매칭으로 accname 계산 자체를 확인한다.
    it('exposes a ReactNode label via aria-labelledby pointing at the rendered span', () => {
      render(<Divider label={<strong>OR</strong>} data-testid="divider" />)
      const separator = screen.getByTestId('divider')
      const labelledby = separator.getAttribute('aria-labelledby')
      expect(labelledby).toBeTruthy()
      expect(separator).not.toHaveAttribute('aria-label')
      expect(document.getElementById(labelledby as string)?.textContent).toBe('OR')
      expect(screen.getByRole('separator', { name: 'OR' })).toBe(separator)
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

    // 리뷰 라운드 1 M9에서 지운 이전 버전(getAllByText 카운트)은 DOM 텍스트 노드
    // 개수만 셀 뿐 accname 계산과 무관해 눈속임 체크였다. 이 assertion 자체는 여전히
    // 유효하지만(정확히 하나의 separator만 그 이름으로 매치되는지, 즉 id 충돌 등으로
    // 이름이 모호해지지 않는지 확인) — 라벨 span의 aria-hidden을 지워도 aria-label이
    // 콘텐츠보다 항상 이기고 separator가 애초에 name-from-content 대상도 아니라서
    // 여전히 통과한다(리뷰 라운드 2 N3: 주석이 실제로 지키는 것보다 더 강하게
    // 주장하고 있었다 — aria-hidden 누락을 잡는 건 이 테스트가 아니라 위 :71-75
    // 테스트다).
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
