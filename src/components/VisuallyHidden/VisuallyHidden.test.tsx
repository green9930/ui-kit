import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VisuallyHidden } from './VisuallyHidden'
import '../../styles/tokens.css'

describe('VisuallyHidden', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a span by default', () => {
    render(<VisuallyHidden>숨은 텍스트</VisuallyHidden>)
    expect(screen.getByText('숨은 텍스트').tagName).toBe('SPAN')
  })

  // display:none/visibility:hidden이 아니라 clip 기법이라 텍스트는 접근성 트리에
  // 그대로 남는다 — getByText가 찾는다는 사실 자체가 이미 증거지만, 명시적으로도
  // 확인한다.
  it('keeps its content in the accessibility tree (findable by text, not display:none)', () => {
    render(<VisuallyHidden>스크린리더 전용</VisuallyHidden>)
    expect(screen.getByText('스크린리더 전용')).toBeInTheDocument()
  })

  it('clips itself to 1x1px rather than removing layout box (display/visibility stay normal)', () => {
    render(<VisuallyHidden data-testid="hidden">텍스트</VisuallyHidden>)
    const computed = getComputedStyle(screen.getByTestId('hidden'))
    expect(computed.position).toBe('absolute')
    expect(computed.width).toBe('1px')
    expect(computed.height).toBe('1px')
    expect(computed.display).not.toBe('none')
  })

  it('renders the child element when asChild is set, with no wrapper span left behind', () => {
    const { container } = render(
      <VisuallyHidden asChild>
        <button type="button">숨은 버튼</button>
      </VisuallyHidden>,
    )
    expect(screen.getByRole('button', { name: '숨은 버튼' })).toBeInTheDocument()
    // 리뷰 라운드 1 M8 — 이전 assertion(`queryByText('span')`)은 텍스트 "span"을
    // 찾는 것이라 애초에 절대 매치될 수 없어, asChild가 통째로 제거돼도 항상
    // 통과하는 눈속임 체크였다. 실제로 원소 트리에 <span>이 남아있지 않은지
    // querySelector로 직접 확인한다.
    expect(container.querySelector('span')).toBeNull()
  })

  // 클립된 콘텐츠가 포커서블한 엘리먼트(예: 스킵 링크)를 담고 있으면 여전히
  // 포커스를 받아야 한다 — display:none이었다면 이 자체가 불가능하다.
  it('keeps a focusable child focusable when used via asChild', async () => {
    const user = userEvent.setup()
    render(
      <VisuallyHidden asChild>
        <button type="button">숨은 버튼</button>
      </VisuallyHidden>,
    )
    const button = screen.getByRole('button')
    await user.tab()
    expect(button).toHaveFocus()
  })

  it('applies the same clip styling whether asChild is used or not', () => {
    render(
      <VisuallyHidden asChild>
        <button type="button" data-testid="hidden-button">
          버튼
        </button>
      </VisuallyHidden>,
    )
    const computed = getComputedStyle(screen.getByTestId('hidden-button'))
    expect(computed.position).toBe('absolute')
    expect(computed.width).toBe('1px')
  })

  it('lets a consumer class win over the internal clip rule (Layer 2 — className override)', () => {
    render(
      <VisuallyHidden data-testid="hidden" className="consumer-override">
        텍스트
      </VisuallyHidden>,
    )
    const node = screen.getByTestId('hidden')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 50px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(node).width).toBe('50px')
  })

  it('forwards ref to the span element by default', () => {
    const ref = createRef<HTMLElement>()
    render(<VisuallyHidden ref={ref}>텍스트</VisuallyHidden>)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('forwards ref to the child element when asChild is set', () => {
    const ref = createRef<HTMLElement>()
    render(
      <VisuallyHidden asChild ref={ref}>
        <button type="button">버튼</button>
      </VisuallyHidden>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('merges className after its own classes', () => {
    render(
      <VisuallyHidden data-testid="hidden" className="extra">
        텍스트
      </VisuallyHidden>,
    )
    expect(screen.getByTestId('hidden').className).toMatch(/\bextra$/)
  })

  it('spreads native props', () => {
    render(
      <VisuallyHidden data-testid="hidden" aria-live="polite">
        텍스트
      </VisuallyHidden>,
    )
    expect(screen.getByTestId('hidden')).toHaveAttribute('aria-live', 'polite')
  })
})
