import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ErrorMessage } from './ErrorMessage'
import '../../styles/tokens.css'

describe('ErrorMessage', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('lets a consumer class win over the internal rule (Layer 2 — className override)', () => {
    render(<ErrorMessage className="consumer-override">이메일 형식이 올바르지 않습니다</ErrorMessage>)
    const message = screen.getByRole('alert')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        font-size: 40px;
      }
    `
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(message).fontSize).toBe('40px')
  })

  it('always renders role="alert"', () => {
    render(<ErrorMessage>이메일 형식이 올바르지 않습니다</ErrorMessage>)
    expect(screen.getByRole('alert')).toHaveTextContent('이메일 형식이 올바르지 않습니다')
  })

  // role은 §4-2 표에서 "고정"이다. 타입에서 Omit으로 막았으므로 정상적인 TS 사용에서는
  // 이 prop 자체를 줄 수 없다 — pnpm build(tsc --noEmit)가 이 디렉티브의 유효성을
  // 실제로 검사한다(esbuild 기반 pnpm test는 타입을 보지 않으므로 이 파일이 유일한
  // 강제 지점이다).
  it('rejects a role override at the type level', () => {
    // @ts-expect-error role은 Omit되어 있어 넘길 수 없어야 한다
    const element = <ErrorMessage role="status">에러</ErrorMessage>
    expect(element).toBeDefined()
  })

  // jsdom의 CSS 엔진은 var()를 실제 값으로 계산하지 않고 참조 문자열을 그대로
  // 돌려준다(실측 확인) — 그래서 정확한 색상값 대신 정확한 시맨틱 별칭을 읽는지를
  // 검증한다. `--uikit-color-danger-700` 같은 팔레트 원시 변수로 바꿔치우면 이 값이
  // 달라지므로 여전히 실질적인 회귀 테스트다.
  it('reads the danger semantic alias, not a raw palette step, for its text color', () => {
    render(<ErrorMessage>에러</ErrorMessage>)
    expect(getComputedStyle(screen.getByRole('alert')).color).toBe(
      'var(--uikit-color-danger-fg)',
    )
  })

  it('forwards ref to the paragraph element', () => {
    const ref = createRef<HTMLParagraphElement>()
    render(<ErrorMessage ref={ref}>에러</ErrorMessage>)
    expect(ref.current).toBeInstanceOf(HTMLParagraphElement)
  })

  it('spreads native props, e.g. id for aria-describedby wiring', () => {
    render(<ErrorMessage id="email-error">에러</ErrorMessage>)
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'email-error')
  })

  it('merges className after its own classes', () => {
    render(<ErrorMessage className="extra">에러</ErrorMessage>)
    expect(screen.getByRole('alert').className).toMatch(/\bextra$/)
  })
})
