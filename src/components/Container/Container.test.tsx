import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Container } from './Container'
import '../../styles/tokens.css'

describe('Container', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<Container>내용</Container>)
    expect(screen.getByText('내용').tagName).toBe('DIV')
  })

  it('defaults to size lg and centered', () => {
    render(<Container>내용</Container>)
    const el = screen.getByText('내용')
    expect(el).toHaveAttribute('data-size', 'lg')
    expect(el).not.toHaveAttribute('data-centered')
  })

  it('reflects size and marks data-centered=false only when centered is turned off', () => {
    render(
      <Container size="xl" centered={false}>
        내용
      </Container>,
    )
    const el = screen.getByText('내용')
    expect(el).toHaveAttribute('data-size', 'xl')
    expect(el).toHaveAttribute('data-centered', 'false')
  })

  it('declares the padding custom property for padding=0 but not when padding is omitted', () => {
    const { rerender } = render(<Container padding={0}>내용</Container>)
    let el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-container-padding')).toBe('var(--uikit-space-0)')

    rerender(<Container>내용</Container>)
    el = screen.getByText('내용')
    expect(el.style.getPropertyValue('--uikit-container-padding')).toBe('')
  })

  // Layer 2(className) 회귀 테스트 — Stack/Text와 같은 패턴.
  it('lets a consumer class win the internal padding declaration', () => {
    render(<Container padding={4} className="consumer-padding-override" />)
    const el = document.querySelector('.consumer-padding-override') as HTMLElement
    // `padding` 셔쓰핸드는 var()가 있으면 jsdom에서 초기값으로 읽혀 캐스케이드 승자를
    // 증명 못 한다(테스트 확립 사실) — Container.module.css가 네 방향을 직접 롱핸드로
    // 선언하므로 그 진짜 롱핸드(paddingTop 등)로 확인한다.
    expect(getComputedStyle(el).paddingTop).toBe('var(--uikit-container-padding, 0)')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-padding-override { padding: 3rem; }`
    document.head.appendChild(consumerStyle)

    // 소비자 쪽은 `padding` 셔쓰핸드를 순수 값(var() 없음)으로 썼으므로 jsdom이 정상
    // 확장해 네 방향 모두 48px(3rem)로 정규화된 계산값을 돌려준다.
    expect(getComputedStyle(el).paddingTop).toBe('48px')
  })

  it('renders <main> in place of the wrapper when asChild is set', () => {
    render(
      <Container asChild data-testid="main">
        <main>안녕</main>
      </Container>,
    )
    const main = screen.getByTestId('main')
    expect(main.tagName).toBe('MAIN')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Container ref={ref}>내용</Container>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Container className="extra">내용</Container>)
    expect(screen.getByText('내용').className).toMatch(/\bextra$/)
  })
})
