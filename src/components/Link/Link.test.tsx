import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link } from './Link'
import { findCssRule } from '../../../test-utils/findCssRule'
import '../../styles/tokens.css'

describe('Link', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  // Button과 동일한 회귀 테스트. `.link[data-variant='inline']`처럼 `:where()` 없이
  // 남으면 (0,2,0)이라 소비자의 단일 class((0,1,0))가 항상 진다.
  it('lets a consumer class win over the internal variant/underline rules (Layer 2 — className override)', () => {
    render(
      <Link href="/next" className="consumer-override">
        이동
      </Link>,
    )
    const link = screen.getByRole('link')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `
      .consumer-override {
        text-decoration: none;
        color: rgb(255, 0, 0);
      }
    `
    document.head.appendChild(consumerStyle)

    const computed = getComputedStyle(link)
    expect(computed.color).toBe('rgb(255, 0, 0)')
    expect(computed.textDecorationLine).toBe('none')
  })

  it('renders an anchor with the given href', () => {
    render(<Link href="/next">이동</Link>)
    expect(screen.getByRole('link', { name: '이동' })).toHaveAttribute('href', '/next')
  })

  it('defaults to variant inline / colorScheme primary', () => {
    render(<Link href="/next">이동</Link>)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('data-variant', 'inline')
    expect(link).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects variant and colorScheme in data attributes', () => {
    render(
      <Link href="/next" variant="standalone" colorScheme="danger">
        이동
      </Link>,
    )
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('data-variant', 'standalone')
    expect(link).toHaveAttribute('data-scheme', 'danger')
  })

  // inline/standalone은 서로 다른 underline 기본값을 갖는다 — 본문 속 링크는 색만으로
  // 구분하면 비색상 신호가 없어(WCAG) 항상 밑줄이 필요하지만, 독립된 링크는 배치만으로
  // 이미 클릭 가능해 보인다.
  it('defaults underline to always for inline variant', () => {
    render(<Link href="/next">이동</Link>)
    expect(screen.getByRole('link')).toHaveAttribute('data-underline', 'always')
  })

  it('defaults underline to hover for standalone variant', () => {
    render(
      <Link href="/next" variant="standalone">
        이동
      </Link>,
    )
    expect(screen.getByRole('link')).toHaveAttribute('data-underline', 'hover')
  })

  it('lets an explicit underline override the variant default', () => {
    render(
      <Link href="/next" underline="none">
        이동
      </Link>,
    )
    expect(screen.getByRole('link')).toHaveAttribute('data-underline', 'none')
  })

  // isExternal은 rel/target을 통째로 덮어쓰지 않는다 — 소비자가 이미 넘긴 rel 토큰에
  // noopener/noreferrer를 보탠다.
  it('merges noopener/noreferrer into an existing rel instead of replacing it', () => {
    render(
      <Link href="https://example.com" isExternal rel="author">
        외부
      </Link>,
    )
    const rel = screen.getByRole('link').getAttribute('rel') ?? ''
    const tokens = rel.split(/\s+/)
    expect(tokens).toContain('author')
    expect(tokens).toContain('noopener')
    expect(tokens).toContain('noreferrer')
  })

  it('adds noopener/noreferrer when isExternal and no rel was given', () => {
    render(
      <Link href="https://example.com" isExternal>
        외부
      </Link>,
    )
    const rel = screen.getByRole('link').getAttribute('rel') ?? ''
    expect(rel.split(/\s+/).sort()).toEqual(['noopener', 'noreferrer'])
  })

  it('defaults target to _blank when isExternal and no target was given', () => {
    render(
      <Link href="https://example.com" isExternal>
        외부
      </Link>,
    )
    expect(screen.getByRole('link')).toHaveAttribute('target', '_blank')
  })

  // target을 이미 명시했다면 isExternal이라도 그 값을 존중한다 — 소비자의 선택을
  // 조용히 덮어쓰지 않는다.
  it('respects an explicit target instead of forcing _blank', () => {
    render(
      <Link href="https://example.com" isExternal target="_self">
        외부
      </Link>,
    )
    expect(screen.getByRole('link')).toHaveAttribute('target', '_self')
  })

  it('does not add rel/target when isExternal is false', () => {
    render(<Link href="/next">이동</Link>)
    const link = screen.getByRole('link')
    expect(link).not.toHaveAttribute('rel')
    expect(link).not.toHaveAttribute('target')
  })

  it('renders an external indicator icon only when isExternal is set', () => {
    render(
      <Link href="https://example.com" isExternal>
        외부
      </Link>,
    )
    const link = screen.getByRole('link')
    expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
  })

  it('does not render the external icon when isExternal is false', () => {
    render(<Link href="/next">이동</Link>)
    expect(screen.getByRole('link').querySelector('svg')).toBeNull()
  })

  it('forwards ref to the anchor element', () => {
    const ref = createRef<HTMLAnchorElement>()
    render(
      <Link href="/next" ref={ref}>
        이동
      </Link>,
    )
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
  })

  it('spreads native props', () => {
    render(
      <Link href="/next" data-testid="nav-link">
        이동
      </Link>,
    )
    expect(screen.getByTestId('nav-link')).toBeInTheDocument()
  })

  it('merges className after its own classes', () => {
    render(
      <Link href="/next" className="extra">
        이동
      </Link>,
    )
    expect(screen.getByRole('link').className).toMatch(/\bextra$/)
  })

  it('calls onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Link href="/next" onClick={onClick}>
        이동
      </Link>,
    )
    await user.click(screen.getByRole('link'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  describe('asChild', () => {
    it('renders the child element instead of an anchor', () => {
      render(
        <Link asChild colorScheme="secondary">
          <a href="/next">이동</a>
        </Link>,
      )
      const link = screen.getByRole('link', { name: '이동' })
      expect(link).toHaveAttribute('href', '/next')
      expect(link).toHaveAttribute('data-scheme', 'secondary')
    })

    it('forwards ref to the child anchor element', () => {
      const ref = createRef<HTMLAnchorElement>()
      render(
        <Link asChild ref={ref}>
          <a href="/next">이동</a>
        </Link>,
      )
      expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    })

    // asChild + isExternal은 Button의 asChild + isLoading과 같은 함정을 갖는다 — Slot은
    // children으로 정확히 하나의 엘리먼트를 받아야 클론할 수 있으므로, 아이콘을 형제로
    // 얹으면 대상이 사라진다. 아이콘이 자식 "안쪽"에 주입되는지, 자식의 기존 내용과
    // 속성이 그대로 남는지, console 경고 없이 동작하는지를 확인한다.
    it('injects the external icon inside the cloned child without breaking it, and applies rel/target', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      render(
        <Link asChild isExternal>
          <a href="https://example.com">외부로 이동</a>
        </Link>,
      )
      const link = screen.getByRole('link')
      expect(link).toHaveTextContent('외부로 이동')
      expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      expect(link).toHaveAttribute('target', '_blank')
      const rel = link.getAttribute('rel') ?? ''
      expect(rel.split(/\s+/).sort()).toEqual(['noopener', 'noreferrer'])
      expect(consoleError).not.toHaveBeenCalled()
      consoleError.mockRestore()
    })

    it('does not inject an icon when isExternal is false', () => {
      render(
        <Link asChild>
          <a href="/next">이동</a>
        </Link>,
      )
      expect(screen.getByRole('link').querySelector('svg')).toBeNull()
    })

    // 리뷰 라운드 1, Important 2. Slot의 mergeProps는 평범한 키에서 자식이 이미 가진
    // 값을 그대로 이기게 한다 — 그래서 자식이 직접 rel을 들고 있으면 Link가 계산한
    // "합친" rel은 Slot을 거치며 버려질 수 있었다. Link.tsx가 Slot에 넘기기 전에
    // 자기 cloneElement로 먼저 합쳐두는지를 검증한다. 이 테스트는 수정 전 코드에서
    // 실패했다(수정 전: rel === "author", noopener/noreferrer 없음 — 픽스 리포트 참고).
    it('merges noopener/noreferrer into a rel the child already carries, under asChild', () => {
      render(
        <Link asChild isExternal>
          <a href="https://example.com" rel="author">
            외부로 이동
          </a>
        </Link>,
      )
      const rel = screen.getByRole('link').getAttribute('rel') ?? ''
      const tokens = rel.split(/\s+/)
      expect(tokens).toContain('author')
      expect(tokens).toContain('noopener')
      expect(tokens).toContain('noreferrer')
    })

    // 같은 문제의 target 쪽. 자식이 이미 target을 갖고 있으면 그 값을 존중해야 한다 —
    // isExternal이 "필요하면 _blank로 기본값을 채운다"는 것 이상으로 소비자의 선택을
    // 덮어쓰면 안 된다.
    it("respects the child's own explicit target under asChild + isExternal", () => {
      render(
        <Link asChild isExternal>
          <a href="https://example.com" target="_self">
            외부로 이동
          </a>
        </Link>,
      )
      expect(screen.getByRole('link')).toHaveAttribute('target', '_self')
    })

    // 리뷰 라운드 1, Minor. 아이콘 주입을 위한 cloneElement가 자식의 나머지 props를
    // 건드리지 않는지 — Button.test.tsx:174-217이 asChild + isLoading에서 같은 종류의
    // 이중 클론을 검증하는 것과 같은 이유다.
    it("preserves the child's own className, onClick, and ref through the icon-injection clone", async () => {
      const user = userEvent.setup()
      const ref = createRef<HTMLAnchorElement>()
      const onClick = vi.fn()
      render(
        <Link asChild isExternal>
          <a href="https://example.com" className="child-class" onClick={onClick} ref={ref}>
            외부로 이동
          </a>
        </Link>,
      )
      const link = screen.getByRole('link')
      expect(link.className).toMatch(/\bchild-class\b/)
      expect(ref.current).toBe(link)
      await user.click(link)
      expect(onClick).toHaveBeenCalledTimes(1)
    })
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
    render(<Link href="/next">이동</Link>)
    const rule = findCssRule(screen.getByRole('link').className, ':focus-visible')
    expect(rule?.style.outline).toContain('var(--uikit-focus-ring-width)')
  })
})
