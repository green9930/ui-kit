import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { HelperText } from './HelperText'
import '../../styles/tokens.css'

describe('HelperText', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal rule (Layer 2 — className override)', () => {
    render(<HelperText className="consumer-override">8자 이상 입력하세요</HelperText>)
    const helper = screen.getByText('8자 이상 입력하세요')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        font-size: 40px;
      }
    `
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(helper).fontSize).toBe('40px')
  })

  it('renders as a paragraph', () => {
    render(<HelperText>8자 이상 입력하세요</HelperText>)
    const helper = screen.getByText('8자 이상 입력하세요')
    expect(helper.tagName).toBe('P')
  })

  // Label과의 구분은 색이 아니라 크기로 낸다 — fg-muted가 이미 AA 바닥이라 그보다
  // 옅은 색을 쓸 수 없다(§3-1 결정). jsdom의 CSS 엔진은 var()를 실제 값으로 풀어
  // 계산하지 않고 참조 문자열을 그대로 돌려주므로(실측 확인), 정확한 픽셀값 대신
  // 올바른 토큰을 읽고 있는지를 검증한다 — 그래도 잘못된 토큰을 참조하거나 리터럴로
  // 바꿔치웠을 때는 여전히 실패하는 실질적인 회귀 테스트다.
  it('uses font-size-xs to separate itself from Label by size, not color', () => {
    render(<HelperText>8자 이상 입력하세요</HelperText>)
    const helper = screen.getByText('8자 이상 입력하세요')
    expect(getComputedStyle(helper).fontSize).toBe('var(--uikit-font-size-xs)')
  })

  it('forwards ref to the paragraph element', () => {
    const ref = createRef<HTMLParagraphElement>()
    render(<HelperText ref={ref}>안내</HelperText>)
    expect(ref.current).toBeInstanceOf(HTMLParagraphElement)
  })

  it('spreads native props, e.g. id for aria-describedby wiring', () => {
    render(<HelperText id="email-hint">이메일로 인증코드를 보냅니다</HelperText>)
    expect(screen.getByText('이메일로 인증코드를 보냅니다')).toHaveAttribute(
      'id',
      'email-hint',
    )
  })

  it('merges className after its own classes', () => {
    render(<HelperText className="extra">안내</HelperText>)
    expect(screen.getByText('안내').className).toMatch(/\bextra$/)
  })
})
