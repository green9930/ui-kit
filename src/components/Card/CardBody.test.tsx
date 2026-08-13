import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardBody } from './CardBody'
import '../../styles/tokens.css'

describe('CardBody', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<CardBody>본문</CardBody>)
    expect(screen.getByText('본문').tagName).toBe('DIV')
  })

  // `padding={0}` vs 미지정 — 이유는 CardHeader.test.tsx의 같은 테스트 주석 참고.
  it('declares the padding custom property for padding=0 but not when padding is omitted', () => {
    const { rerender } = render(<CardBody padding={0}>본문</CardBody>)
    let el = screen.getByText('본문')
    expect(el.style.getPropertyValue('--uikit-card-body-padding')).toBe('var(--uikit-space-0)')

    rerender(<CardBody padding={1.5}>본문</CardBody>)
    el = screen.getByText('본문')
    expect(el.style.getPropertyValue('--uikit-card-body-padding')).toBe('var(--uikit-space-1-5)')

    rerender(<CardBody>본문</CardBody>)
    el = screen.getByText('본문')
    expect(el.style.getPropertyValue('--uikit-card-body-padding')).toBe('')
  })

  it('resolves padding through the card padding token by default', () => {
    render(<CardBody>본문</CardBody>)
    const computed = getComputedStyle(screen.getByText('본문'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      expect(computed[side]).toBe('var(--uikit-card-body-padding, var(--uikit-card-padding))')
    }
  })

  // 구분선은 CardHeader/CardFooter만 그린다 — 본문까지 그리면 헤더 아래에 선이 겹쳐
  // 2px가 되거나 헤더 없는 카드에서 본문 위에만 선이 뜬다.
  it('draws no divider of its own', () => {
    render(<CardBody>본문</CardBody>)
    const computed = getComputedStyle(screen.getByText('본문'))
    // 선언이 없을 때 border-style의 초기값은 none이다(실측).
    expect(computed.borderTopStyle).toBe('none')
    expect(computed.borderBottomStyle).toBe('none')
  })

  it('lets a consumer class win the internal padding declaration', () => {
    render(<CardBody padding={4} className="consumer-body-override" />)
    const el = document.querySelector('.consumer-body-override') as HTMLElement

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-body-override { padding: 3rem; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(el).paddingTop).toBe('48px')
  })

  it('renders <section> in place of the wrapper when asChild is set', () => {
    render(
      <CardBody asChild data-testid="section">
        <section>본문</section>
      </CardBody>,
    )
    expect(screen.getByTestId('section').tagName).toBe('SECTION')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<CardBody ref={ref}>본문</CardBody>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<CardBody className="extra">본문</CardBody>)
    expect(screen.getByText('본문').className).toMatch(/\bextra$/)
  })
})
