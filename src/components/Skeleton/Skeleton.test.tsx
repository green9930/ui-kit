import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Skeleton } from './Skeleton'
import '../../styles/tokens.css'

describe('Skeleton', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('defaults to variant text with a single line', () => {
    render(<Skeleton data-testid="skeleton" />)
    expect(screen.getByTestId('skeleton')).toHaveAttribute('data-variant', 'text')
  })

  it('reflects variant in a data attribute', () => {
    render(<Skeleton data-testid="skeleton" variant="circle" />)
    expect(screen.getByTestId('skeleton')).toHaveAttribute('data-variant', 'circle')
  })

  // Skeleton은 로딩 placeholder일 뿐 스스로 알릴 라벨이 없다(스펙에 label류 prop이
  // 없다) — 그래서 통째로 aria-hidden이어야 스크린리더가 의미 없는 도형을 여러 번
  // 읽는 잡음을 만들지 않는다.
  it('is hidden from assistive tech (a shape carries no information on its own)', () => {
    render(<Skeleton data-testid="skeleton" />)
    expect(screen.getByTestId('skeleton')).toHaveAttribute('aria-hidden', 'true')
  })

  it('applies numeric width/height as pixel dimensions', () => {
    render(<Skeleton data-testid="skeleton" width={120} height={16} />)
    const skeleton = screen.getByTestId('skeleton')
    expect(skeleton.style.width).toBe('120px')
    expect(skeleton.style.height).toBe('16px')
  })

  it('passes through a string width/height as-is', () => {
    render(<Skeleton data-testid="skeleton" width="50%" />)
    expect(screen.getByTestId('skeleton').style.width).toBe('50%')
  })

  describe('lines (variant="text" only)', () => {
    it('renders one skeleton per requested line', () => {
      render(<Skeleton data-testid="skeleton" lines={3} />)
      const wrapper = screen.getByTestId('skeleton')
      expect(wrapper.children).toHaveLength(3)
    })

    it('shortens the last line to 75% width when no explicit width is given', () => {
      render(<Skeleton data-testid="skeleton" lines={2} />)
      const wrapper = screen.getByTestId('skeleton')
      const [first, last] = Array.from(wrapper.children) as HTMLElement[]
      expect(first.style.width).toBe('')
      expect(last.style.width).toBe('75%')
    })

    it('hides the multi-line wrapper from assistive tech, same as the single-node case', () => {
      render(<Skeleton data-testid="skeleton" lines={3} />)
      expect(screen.getByTestId('skeleton')).toHaveAttribute('aria-hidden', 'true')
    })

    // lines={1}(또는 미지정)은 여러 줄 래퍼를 만들 이유가 없다 — 단일 span 경로를
    // 그대로 타야 DOM이 불필요하게 깊어지지 않는다.
    it('renders a single node (no wrapper) when lines is 1 or omitted', () => {
      render(<Skeleton data-testid="skeleton" />)
      expect(screen.getByTestId('skeleton').children).toHaveLength(0)
    })

    // 결정: circle/rect에 lines가 같이 오면 조용히 무시한다(타입 에러도, 런타임
    // 경고도 없다) — variant를 text에서 circle로 바꾸는 리팩터링 중 lines를 지우는
    // 걸 잊는 실수가 흔한데, 그 실수가 앱을 깨뜨리기보다 "lines가 없었던 것처럼"
    // 동작하는 쪽이 안전하다.
    it('ignores lines when variant is circle', () => {
      render(<Skeleton data-testid="skeleton" variant="circle" lines={3} />)
      expect(screen.getByTestId('skeleton').children).toHaveLength(0)
      expect(screen.getByTestId('skeleton')).toHaveAttribute('data-variant', 'circle')
    })

    it('ignores lines when variant is rect', () => {
      render(<Skeleton data-testid="skeleton" variant="rect" lines={5} />)
      expect(screen.getByTestId('skeleton').children).toHaveLength(0)
    })

    // 리뷰 라운드 1 M15 — 소비자 style은 실제로 DOM에 반영되는 루트 하나(여러 줄
    // 경로에서는 바깥 래퍼)에만 얹혀야 한다. 수정 전에는 각 줄에도 같은 style이
    // 복사돼 예를 들어 opacity 같은 값이 중첩 적용됐다.
    it('applies consumer style once on the wrapper, not compounded onto every line', () => {
      render(<Skeleton data-testid="skeleton" lines={2} style={{ opacity: 0.5 }} />)
      const wrapper = screen.getByTestId('skeleton')
      expect(wrapper.style.opacity).toBe('0.5')
      const [first, second] = Array.from(wrapper.children) as HTMLElement[]
      expect(first.style.opacity).toBe('')
      expect(second.style.opacity).toBe('')
    })
  })

  // 리뷰 라운드 1 M5 — Skeleton은 이제 Avatar의 크기 토큰을 빌려 쓰지 않고 자기
  // 전용 토큰(--uikit-skeleton-size-*)을 읽는다. Avatar 크기 사다리를 나중에
  // 조정해도 Skeleton이 조용히 같이 바뀌지 않는다는 걸 이 assertion이 고정한다.
  it('maps variant to its own dedicated size token, not a borrowed Avatar token', () => {
    const { rerender } = render(<Skeleton data-testid="skeleton" variant="circle" />)
    expect(getComputedStyle(screen.getByTestId('skeleton')).width).toBe(
      'var(--uikit-skeleton-size-circle)',
    )

    rerender(<Skeleton data-testid="skeleton" variant="rect" />)
    expect(getComputedStyle(screen.getByTestId('skeleton')).height).toBe(
      'var(--uikit-skeleton-size-rect)',
    )

    rerender(<Skeleton data-testid="skeleton" variant="text" />)
    expect(getComputedStyle(screen.getByTestId('skeleton')).height).toBe(
      'var(--uikit-skeleton-size-text)',
    )
  })

  it('drives the shimmer from --uikit-skeleton-duration', () => {
    render(<Skeleton data-testid="skeleton" />)
    expect(getComputedStyle(screen.getByTestId('skeleton')).animationDuration).toBe(
      'var(--uikit-skeleton-duration)',
    )
  })

  // jsdom은 prefers-reduced-motion 미디어 피처를 매칭하지 않으므로 getComputedStyle로
  // "실제로 애니메이션이 꺼졌다"를 직접 확인할 수 없다(:hover와 같은 한계). 대신
  // 실제로 주입된 CSSOM에서 해당 media rule과 그 안의 선언을 찾아 확인한다 — 소스
  // 텍스트 정규식이 아니라 파싱된 규칙이라 규칙이 삭제되면 이 테스트도 실패한다.
  it('declares an explicit animation:none override inside prefers-reduced-motion (tokens.css does not lower --uikit-skeleton-duration, so this component must disable the animation itself)', () => {
    let found: CSSStyleRule | undefined
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSMediaRule && rule.media.mediaText.includes('prefers-reduced-motion')) {
          for (const inner of Array.from(rule.cssRules)) {
            if (inner instanceof CSSStyleRule && inner.selectorText.includes('skeleton')) {
              found = inner
            }
          }
        }
      }
    }
    expect(found).toBeDefined()
    expect(found?.style.getPropertyValue('animation')).toBe('none')
  })

  it('lets a consumer class win over the internal variant rule (Layer 2 — className override)', () => {
    render(<Skeleton data-testid="skeleton" className="consumer-override" />)
    const skeleton = screen.getByTestId('skeleton')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { height: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(skeleton).height).toBe('999px')
  })

  it('forwards ref to the root span', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Skeleton ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('merges className after its own classes', () => {
    render(<Skeleton data-testid="skeleton" className="extra" />)
    expect(screen.getByTestId('skeleton').className).toMatch(/\bextra$/)
  })
})
