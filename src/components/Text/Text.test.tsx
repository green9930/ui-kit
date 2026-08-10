import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Text } from './Text'
import '../../styles/tokens.css'

describe('Text', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a paragraph with its children', () => {
    render(<Text>안내 문구</Text>)
    expect(screen.getByText('안내 문구').tagName).toBe('P')
  })

  it('defaults to size md / tone default', () => {
    render(<Text>안내 문구</Text>)
    const text = screen.getByText('안내 문구')
    expect(text).toHaveAttribute('data-size', 'md')
    expect(text).toHaveAttribute('data-tone', 'default')
  })

  it('reflects size/weight/tone/align in data attributes', () => {
    render(
      <Text size="lg" weight="bold" tone="muted" align="center">
        안내 문구
      </Text>,
    )
    const text = screen.getByText('안내 문구')
    expect(text).toHaveAttribute('data-size', 'lg')
    expect(text).toHaveAttribute('data-weight', 'bold')
    expect(text).toHaveAttribute('data-tone', 'muted')
    expect(text).toHaveAttribute('data-align', 'center')
  })

  // Layer 2(className) 회귀 테스트 — Button/Link와 같은 패턴.
  it('lets a consumer class win over the internal tone rule', () => {
    render(
      <Text tone="muted" className="consumer-override">
        안내 문구
      </Text>,
    )
    const text = screen.getByText('안내 문구')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { color: rgb(255, 0, 0); }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(text).color).toBe('rgb(255, 0, 0)')
  })

  // truncate={1}도 truncate={2}와 같은 -webkit-line-clamp 경로를 타는지 확인한다.
  // jsdom은 실제 레이아웃 클램프를 렌더링하진 않지만, 클램프에 필요한 네 속성
  // (display/-webkit-box-orient/-webkit-line-clamp/overflow)이 전부 캐스케이드에서
  // 이겼는지는 getComputedStyle로 검증 가능하다. Fix 1 M7 — 이전 버전은 제목이
  // "truncate=1과 truncate=2" 둘 다를 가리켰지만 실제로는 1만 돌렸고, 클램프를
  // 만드는 네 속성 중 두 개(-webkit-box-orient/-webkit-line-clamp)는 검증하지
  // 않았다. 둘 다 돌리고 네 속성을 전부 확인한다.
  it.each([1, 2])('applies every -webkit-line-clamp co-operating property for truncate=%i', (n) => {
    render(<Text truncate={n}>{`${n}줄로 잘려야 하는 아주 긴 문장입니다`}</Text>)
    const text = screen.getByText(`${n}줄로 잘려야 하는 아주 긴 문장입니다`)
    const computed = getComputedStyle(text)
    expect(computed.display).toBe('-webkit-box')
    expect(computed.getPropertyValue('-webkit-box-orient')).toBe('vertical')
    expect(computed.getPropertyValue('-webkit-line-clamp')).toBe('var(--uikit-line-clamp)')
    expect(computed.overflow).toBe('hidden')
    expect(text.style.getPropertyValue('--uikit-line-clamp')).toBe(String(n))
  })

  it('does not apply truncate styles when the prop is omitted', () => {
    render(<Text>잘리지 않는 문장</Text>)
    const text = screen.getByText('잘리지 않는 문장')
    expect(text).not.toHaveAttribute('data-truncate')
    expect(getComputedStyle(text).display).not.toBe('-webkit-box')
  })

  it('forwards ref to the paragraph element', () => {
    const ref = createRef<HTMLParagraphElement>()
    render(<Text ref={ref}>안내 문구</Text>)
    expect(ref.current).toBeInstanceOf(HTMLParagraphElement)
  })

  it('merges className after its own classes', () => {
    render(<Text className="extra">안내 문구</Text>)
    expect(screen.getByText('안내 문구').className).toMatch(/\bextra$/)
  })
})
