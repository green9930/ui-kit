import { createRef, type CSSProperties } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AspectRatio } from './AspectRatio'
import '../../styles/tokens.css'

describe('AspectRatio', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('defaults to a 16/9 ratio when none is given', () => {
    render(<AspectRatio data-testid="box" />)
    expect(getComputedStyle(screen.getByTestId('box')).aspectRatio).toBe('var(--uikit-aspect-ratio, 16 / 9)')
  })

  it('sets the ratio as a CSS custom property from the ratio prop', () => {
    render(<AspectRatio ratio={4 / 3} data-testid="box" />)
    expect(screen.getByTestId('box').style.getPropertyValue('--uikit-aspect-ratio')).toBe(
      String(4 / 3),
    )
  })

  it('renders children inside the ratio box', () => {
    render(
      <AspectRatio>
        <img src="/photo.jpg" alt="사진" />
      </AspectRatio>,
    )
    expect(screen.getByAltText('사진')).toBeInTheDocument()
  })

  // 리뷰 라운드 1 M12 — `:where(.aspectRatio) > *` 규칙이 이전에는 어떤 테스트로도
  // 지켜지지 않아, 지워도 테스트가 초록불이었다. AspectRatio의 목적 자체가 "자식이
  // 무엇이든 이 비율 박스를 가득 채운다"이므로 그 동작을 직접 고정한다.
  it('stretches its child to fill the ratio box', () => {
    render(
      <AspectRatio>
        <img data-testid="child" src="/photo.jpg" alt="사진" />
      </AspectRatio>,
    )
    const computed = getComputedStyle(screen.getByTestId('child'))
    expect(computed.width).toBe('100%')
    expect(computed.height).toBe('100%')
  })

  // 리뷰 라운드 1 M12 — 커스텀 프로퍼티는 상속되므로, ratio를 안 준 인스턴스라도
  // 조상이 같은 이름의 변수를 선언해두면 그 값이 새어 들어온다(AspectRatio.module.css
  // 주석 참고). 여기서는 "실제로 그렇게 새어 들어온다"는 사실 자체를 문서화하는
  // 회귀 방지 테스트다 — 스코프를 좁히기로 결정하면 이 테스트가 먼저 깨져야 한다.
  it('inherits --uikit-aspect-ratio from an ancestor when ratio itself is not given', () => {
    const { container } = render(
      <div style={{ '--uikit-aspect-ratio': '2' } as CSSProperties}>
        <AspectRatio data-testid="box" />
      </div>,
    )
    const box = container.querySelector('[data-testid="box"]') as HTMLElement
    expect(box.style.getPropertyValue('--uikit-aspect-ratio')).toBe('')
    expect(getComputedStyle(box).getPropertyValue('--uikit-aspect-ratio').trim()).toBe('2')
  })

  it('merges an explicit style prop with the ratio custom property', () => {
    render(<AspectRatio ratio={1} style={{ backgroundColor: 'red' }} data-testid="box" />)
    const box = screen.getByTestId('box')
    expect(box.style.backgroundColor).toBe('red')
    expect(box.style.getPropertyValue('--uikit-aspect-ratio')).toBe('1')
  })

  it('lets a consumer class win over the internal width rule (Layer 2 — className override)', () => {
    render(<AspectRatio className="consumer-override" data-testid="box" />)
    const box = screen.getByTestId('box')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 200px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(box).width).toBe('200px')
  })

  it('forwards ref to the root div', () => {
    const ref = createRef<HTMLDivElement>()
    render(<AspectRatio ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<AspectRatio className="extra" data-testid="box" />)
    expect(screen.getByTestId('box').className).toMatch(/\bextra$/)
  })

  it('spreads native props', () => {
    render(<AspectRatio data-testid="box" aria-hidden="true" />)
    expect(screen.getByTestId('box')).toHaveAttribute('aria-hidden', 'true')
  })
})
