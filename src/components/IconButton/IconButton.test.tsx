import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IconButton } from './IconButton'
import { findCssRule } from '../../../test-utils/findCssRule'
// 토큰/스킴 CSS를 로드해 solid variant의 background-color가 실제 색상값으로
// 계산되게 한다 — Button.test.tsx와 동일한 이유.
import '../../styles/tokens.css'

const StarIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 1.5 10 6l4.5.4-3.4 3 1 4.4L8 11.5 3.9 13.8l1-4.4-3.4-3L6 6z" />
  </svg>
)

describe('IconButton', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // Button/Input과 동일한 회귀 테스트 대상. `.iconButton[data-size='md']`처럼
  // `:where()` 없이 남으면 (0,2,0)이라 소비자의 단일 class((0,1,0))가 항상 진다.
  it('lets a consumer class win over the internal size/variant rules (Layer 2 — className override)', () => {
    render(
      <IconButton aria-label="즐겨찾기" className="consumer-override">
        <StarIcon />
      </IconButton>,
    )
    const button = screen.getByRole('button')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        background-color: rgb(255, 0, 0);
        width: 999px;
      }
    `
    document.head.appendChild(consumerStyle)

    const computed = getComputedStyle(button)
    expect(computed.backgroundColor).toBe('rgb(255, 0, 0)')
    expect(computed.width).toBe('999px')
  })

  it('defaults to solid / md / primary', () => {
    render(
      <IconButton aria-label="즐겨찾기">
        <StarIcon />
      </IconButton>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('data-variant', 'solid')
    expect(button).toHaveAttribute('data-size', 'md')
    expect(button).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects variant, size, and colorScheme in data attributes', () => {
    render(
      <IconButton aria-label="삭제" variant="outline" size="lg" colorScheme="danger">
        <StarIcon />
      </IconButton>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('data-variant', 'outline')
    expect(button).toHaveAttribute('data-size', 'lg')
    expect(button).toHaveAttribute('data-scheme', 'danger')
  })

  it('uses its accessible name from aria-label, not from the icon', () => {
    render(
      <IconButton aria-label="즐겨찾기에 추가">
        <StarIcon />
      </IconButton>,
    )
    expect(screen.getByRole('button', { name: '즐겨찾기에 추가' })).toBeInTheDocument()
  })

  // IconButton은 정사각형이다 — Button처럼 min-width만 있는 게 아니라 width=height를
  // 명시하고, 각 size 단계마다 control-height 토큰을 그대로 재사용한다(Input/Textarea와
  // 같은 사다리 공유, §3-3). jsdom의 CSS 엔진은 var()를 실제 픽셀값으로 계산하지
  // 않고 참조 문자열을 그대로 돌려준다(실측 확인) — 그래서 정확한 px 대신 정확한
  // 토큰을 읽는지를 검증한다. width와 height가 같은 토큰을 가리키는지, size마다
  // 올바른 단계를 참조하는지는 여전히 실질적으로 검증된다.
  it.each([
    ['sm', 'var(--uikit-control-height-sm)'],
    ['md', 'var(--uikit-control-height-md)'],
    ['lg', 'var(--uikit-control-height-lg)'],
  ] as const)('is a square sized from --uikit-control-height-%s', (size, expectedVar) => {
    render(
      <IconButton aria-label="즐겨찾기" size={size}>
        <StarIcon />
      </IconButton>,
    )
    const computed = getComputedStyle(screen.getByRole('button'))
    expect(computed.width).toBe(expectedVar)
    expect(computed.height).toBe(expectedVar)
    // Button의 min-width는 "최소 너비 보장"이지만 여기서는 "정사각 고정"이 목적이라
    // width와 같은 토큰으로 명시돼야 한다(브리프의 "explicit reset" 요구).
    expect(computed.minWidth).toBe(expectedVar)
  })

  // jsdom의 CSS 엔진(cssstyle)이 padding-inline 같은 logical property shorthand를
  // 항상 개별 physical 값으로 풀어주진 않아 paddingLeft/paddingRight로 검증한다.
  it('does not carry Button-style padding-inline that would break the square', () => {
    render(
      <IconButton aria-label="즐겨찾기">
        <StarIcon />
      </IconButton>,
    )
    const computed = getComputedStyle(screen.getByRole('button'))
    expect(computed.paddingLeft).toBe('0')
    expect(computed.paddingRight).toBe('0')
  })

  it('applies a fully round radius when isRound is set', () => {
    render(
      <IconButton aria-label="즐겨찾기" isRound>
        <StarIcon />
      </IconButton>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('data-round', 'true')
    expect(getComputedStyle(button).borderRadius).toBe('var(--uikit-radius-full)')
  })

  it('calls onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton aria-label="즐겨찾기" onClick={onClick}>
        <StarIcon />
      </IconButton>,
    )
    await user.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not call onClick when disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton aria-label="즐겨찾기" disabled onClick={onClick}>
        <StarIcon />
      </IconButton>,
    )
    await user.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('is disabled and marked busy while loading', () => {
    render(
      <IconButton aria-label="즐겨찾기" isLoading>
        <StarIcon />
      </IconButton>,
    )
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  // isLoading이 아이콘을 스피너로 완전히 바꿔치우더라도, 이름은 children이 아니라
  // aria-label에서만 오므로 그대로 남아 있어야 한다.
  it('keeps its accessible name from aria-label while the spinner replaces the icon', () => {
    render(
      <IconButton aria-label="즐겨찾기에 추가" isLoading>
        <StarIcon />
      </IconButton>,
    )
    const button = screen.getByRole('button', { name: '즐겨찾기에 추가' })
    expect(button.querySelector('svg')).not.toBeInTheDocument()
    expect(button.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })

  it('defaults type to "button" so it does not submit forms accidentally', () => {
    render(
      <IconButton aria-label="즐겨찾기">
        <StarIcon />
      </IconButton>,
    )
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  it('forwards ref to the button element', () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <IconButton aria-label="즐겨찾기" ref={ref}>
        <StarIcon />
      </IconButton>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('spreads native props', () => {
    render(
      <IconButton aria-label="즐겨찾기" data-testid="fav">
        <StarIcon />
      </IconButton>,
    )
    expect(screen.getByTestId('fav')).toBeInTheDocument()
  })

  it('merges className after its own classes', () => {
    render(
      <IconButton aria-label="즐겨찾기" className="extra">
        <StarIcon />
      </IconButton>,
    )
    expect(screen.getByRole('button').className).toMatch(/\bextra$/)
  })

  // 타입 레벨 강제. aria-label을 ButtonHTMLAttributes에서 Omit한 뒤 필수 string으로
  // 재선언했으므로, 빠뜨리면 컴파일이 막혀야 한다. esbuild 기반 pnpm test는 타입을
  // 보지 않으므로 이 디렉티브는 pnpm build(tsc --noEmit)가 검증하는 게 유일한 지점이다.
  it('rejects a missing aria-label at the type level', () => {
    // @ts-expect-error aria-label 없이는 컴파일되지 않아야 한다
    const element = <IconButton>{<StarIcon />}</IconButton>
    expect(element).toBeDefined()
  })

  // Button과 같은 이유 — 세 스피너(공개 Spinner, Button, IconButton)의 두께는
  // --uikit-spinner-border 한 곳에서만 나온다(스펙 §4-4).
  it('draws its private spinner from the shared --uikit-spinner-border token', () => {
    render(
      <IconButton aria-label="즐겨찾기" isLoading>
        <StarIcon />
      </IconButton>,
    )
    const spinner = screen.getByRole('button').querySelector('[aria-hidden="true"]') as HTMLElement
    const computed = getComputedStyle(spinner)
    expect(computed.borderTopWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderRightWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderBottomWidth).toBe('var(--uikit-spinner-border)')
    expect(computed.borderLeftWidth).toBe('var(--uikit-spinner-border)')
  })

  /*
   * 최종 리뷰 I1 회귀 테스트. --uikit-focus-ring-width는 원래 Input/Textarea의 링만
   * 읽고 나머지 일곱 컴포넌트는 2px을 각자 박아뒀다 — 소비자가 토큰을 4px로 덮으면
   * 두 컴포넌트만 두꺼워지고 일곱은 그대로라, 한 화면 안에서 포커스 표시가 갈렸다.
   * jsdom에는 :focus-visible 히스토리가 없어 getComputedStyle로 읽을 수 없으므로
   * 주입된 CSSOM 규칙에서 선언을 직접 확인한다(findCssRule의 근거). 이 규칙과
   * 경합하는 다른 outline 선언이 없어 "선언 = 결과"다.
   */
  it('draws its focus outline from the shared --uikit-focus-ring-width token', () => {
    render(
      <IconButton aria-label="즐겨찾기">
        <StarIcon />
      </IconButton>,
    )
    const rule = findCssRule(screen.getByRole('button').className, ':focus-visible')
    expect(rule?.style.outline).toContain('var(--uikit-focus-ring-width)')
  })
})
