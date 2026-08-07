import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Label } from './Label'
import '../../styles/tokens.css'

describe('Label', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // Button/Checkbox와 동일한 회귀 테스트. `.label[data-size='md']`처럼 `:where()` 없이
  // 남으면 (0,2,0)이라 소비자의 단일 class((0,1,0))가 항상 진다.
  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Label className="consumer-override">이름</Label>)
    const label = screen.getByText('이름')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        font-size: 40px;
      }
    `
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(label).fontSize).toBe('40px')
  })

  it('renders its children', () => {
    render(<Label>이름</Label>)
    expect(screen.getByText('이름')).toBeInTheDocument()
  })

  it('defaults to size md', () => {
    render(<Label>이름</Label>)
    expect(screen.getByText('이름').closest('label')).toHaveAttribute('data-size', 'md')
  })

  it('connects to a form control via htmlFor', () => {
    render(<Label htmlFor="email">이메일</Label>)
    expect(screen.getByText('이메일').closest('label')).toHaveAttribute('for', 'email')
  })

  // isRequired 표식은 시각 장치일 뿐이다 — 의미(필수)는 연결된 컨트롤의 aria-required가
  // 담당하므로, 마커 자체는 접근성 트리에서 빠져 있어야 스크린리더가 "별표"를 잡음으로
  // 읽지 않는다.
  it('renders the required marker as decoration only, hidden from the accessibility tree', () => {
    render(<Label isRequired data-testid="label">이름</Label>)
    const label = screen.getByTestId('label')
    const marker = label.querySelector('[aria-hidden="true"]')
    expect(marker).not.toBeNull()
    expect(marker?.textContent).toContain('*')
  })

  it('does not render a marker when isRequired is false', () => {
    render(<Label data-testid="label">이름</Label>)
    const label = screen.getByTestId('label')
    expect(label.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  // Label은 htmlFor로 외부 컨트롤을 가리킬 뿐 감싸지 않으므로 자체 isDisabled prop이
  // 없다 — "폼 컨트롤을 따라간다"는 상태는 소비자가 data-disabled를 직접 얹었을 때만
  // 반영된다.
  it('dims when a consumer mirrors the form control state via data-disabled', () => {
    render(<Label data-disabled="true" data-testid="label">이름</Label>)
    const label = screen.getByTestId('label')
    const computed = getComputedStyle(label)
    expect(computed.cursor).toBe('not-allowed')
  })

  it('forwards ref to the label element', () => {
    const ref = createRef<HTMLLabelElement>()
    render(<Label ref={ref}>이름</Label>)
    expect(ref.current).toBeInstanceOf(HTMLLabelElement)
  })

  it('spreads native props', () => {
    render(<Label data-testid="name-label">이름</Label>)
    expect(screen.getByTestId('name-label')).toBeInTheDocument()
  })

  it('merges className after its own classes', () => {
    render(<Label className="extra">이름</Label>)
    expect((screen.getByText('이름').closest('label') as HTMLElement).className).toMatch(/\bextra$/)
  })
})
