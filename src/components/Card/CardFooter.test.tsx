import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardFooter } from './CardFooter'
import '../../styles/tokens.css'

describe('CardFooter', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<CardFooter>바닥</CardFooter>)
    expect(screen.getByText('바닥').tagName).toBe('DIV')
  })

  // `padding={0}` vs 미지정 — 이유는 CardHeader.test.tsx의 같은 테스트 주석 참고.
  it('declares the padding custom property for padding=0 but not when padding is omitted', () => {
    const { rerender } = render(<CardFooter padding={0}>바닥</CardFooter>)
    let el = screen.getByText('바닥')
    expect(el.style.getPropertyValue('--uikit-card-footer-padding')).toBe('var(--uikit-space-0)')

    rerender(<CardFooter>바닥</CardFooter>)
    el = screen.getByText('바닥')
    expect(el.style.getPropertyValue('--uikit-card-footer-padding')).toBe('')
  })

  it('resolves padding through the card padding token by default', () => {
    render(<CardFooter>바닥</CardFooter>)
    const computed = getComputedStyle(screen.getByText('바닥'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      expect(computed[side]).toBe('var(--uikit-card-footer-padding, var(--uikit-card-padding))')
    }
  })

  // 스펙 §2-3 — 푸터는 위쪽에 그린다(헤더의 거울상). 아래쪽에 그리면 카드 맨 밑에
  // 선이 하나 더 생긴다.
  it('draws a top divider by default and none at the bottom', () => {
    render(<CardFooter>바닥</CardFooter>)
    const el = screen.getByText('바닥')
    expect(el).not.toHaveAttribute('data-divider')
    const computed = getComputedStyle(el)
    expect(computed.borderTopStyle).toBe('solid')
    expect(computed.borderTopWidth).toBe('var(--uikit-border-width-thin)')
    expect(computed.borderTopColor).toBe('var(--uikit-color-border)')
    expect(computed.borderBottomStyle).toBe('none')
  })

  it('turns the divider off with divider={false}', () => {
    render(<CardFooter divider={false}>바닥</CardFooter>)
    const el = screen.getByText('바닥')
    expect(el).toHaveAttribute('data-divider', 'false')
    expect(getComputedStyle(el).borderTopWidth).toBe('0px')
  })

  it('lets a consumer class win the internal padding declaration', () => {
    render(<CardFooter padding={4} className="consumer-footer-override" />)
    const el = document.querySelector('.consumer-footer-override') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-footer-override { padding: 3rem; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).paddingTop).toBe('48px')
  })

  it('renders <footer> in place of the wrapper when asChild is set', () => {
    render(
      <CardFooter asChild data-testid="footer">
        <footer>바닥</footer>
      </CardFooter>,
    )
    expect(screen.getByTestId('footer').tagName).toBe('FOOTER')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<CardFooter ref={ref}>바닥</CardFooter>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<CardFooter className="extra">바닥</CardFooter>)
    expect(screen.getByText('바닥').className).toMatch(/\bextra$/)
  })
})
