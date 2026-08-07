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
  // jsdom은 실제 레이아웃 클램프를 렌더링하진 않지만, 선언된 값이 캐스케이드에서
  // 이겼는지는 getComputedStyle로 검증 가능하다.
  it('applies the same -webkit-line-clamp mechanism for truncate=1 and truncate=2', () => {
    render(<Text truncate={1}>한 줄로 잘려야 하는 아주 긴 문장입니다</Text>)
    const text = screen.getByText('한 줄로 잘려야 하는 아주 긴 문장입니다')
    const computed = getComputedStyle(text)
    expect(computed.display).toBe('-webkit-box')
    expect(computed.overflow).toBe('hidden')
    expect(text.style.getPropertyValue('--uikit-text-line-clamp')).toBe('1')
  })

  it('does not apply truncate styles when the prop is omitted', () => {
    render(<Text>잘리지 않는 문장</Text>)
    const text = screen.getByText('잘리지 않는 문장')
    expect(text).not.toHaveAttribute('data-truncate')
    expect(getComputedStyle(text).display).not.toBe('-webkit-box')
  })

  it('renders the child element when asChild is set', () => {
    render(
      <Text asChild size="lg">
        <span>인라인 텍스트</span>
      </Text>,
    )
    const el = screen.getByText('인라인 텍스트')
    expect(el.tagName).toBe('SPAN')
    expect(el).toHaveAttribute('data-size', 'lg')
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
