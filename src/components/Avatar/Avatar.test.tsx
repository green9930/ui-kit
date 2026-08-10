import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Avatar } from './Avatar'
import '../../styles/tokens.css'

describe('Avatar', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders an img when src is given and the image has not errored', () => {
    render(<Avatar src="/me.png" name="Jane Doe" data-testid="avatar" />)
    const img = screen.getByTestId('avatar').querySelector('img')
    expect(img).not.toBeNull()
    expect(img).toHaveAttribute('src', '/me.png')
  })

  // 서구식 이름: 첫 토큰 + 마지막 토큰의 첫 글자.
  it("derives Western initials from the first and last name tokens ('Jane Doe' -> 'JD')", () => {
    render(<Avatar name="Jane Doe" />)
    expect(screen.getByText('JD')).toBeInTheDocument()
  })

  // 한글 이름: 성이 앞에 오고 공백 없이 붙어 있으므로 앞 두 글자 규칙을 적용하면
  // 이름 절반만 잘려 의미 없는 조합이 된다. 첫 글자(성) 한 글자만 쓴다.
  it("derives a single Hangul initial for a Korean name ('김민수' -> '김')", () => {
    render(<Avatar name="김민수" />)
    expect(screen.getByText('김')).toBeInTheDocument()
  })

  it('uses the single available letter when the name has only one token', () => {
    render(<Avatar name="Cher" />)
    expect(screen.getByText('C')).toBeInTheDocument()
  })

  it('uppercases Western initials regardless of input casing', () => {
    render(<Avatar name="jane doe" />)
    expect(screen.getByText('JD')).toBeInTheDocument()
  })

  // 사진이 로드되면 <img alt>가 접근 가능한 이름을 책임지므로, 이니셜을 담은
  // 컨테이너까지 이중으로 이름을 노출할 필요가 없다 — 로드된 이미지 뒤에서
  // aria-hidden 처리된다. Fix 1 M7 — 제목이 "…hides them once it loads"라고
  // 주장하면서도 실제로는 이니셜이 사라졌는지 확인하지 않았다. 이제 확인한다.
  it('falls back to initials before the image loads and hides them once it loads', () => {
    render(<Avatar src="/me.png" name="Jane Doe" data-testid="avatar" />)
    expect(screen.getByText('JD')).toBeInTheDocument()
    const img = screen.getByTestId('avatar').querySelector('img') as HTMLImageElement
    fireEvent.load(img)
    expect(img).not.toHaveAttribute('data-hidden')
    expect(screen.queryByText('JD')).not.toBeInTheDocument()
  })

  // Fix 1 M8 — 브라우저 캐시 히트로 이미지가 mount 시점에 이미 완료돼 있는
  // 경우의 보정 로직(Avatar.tsx의 두 번째 useEffect)은 지금까지 테스트되지
  // 않았다. jsdom은 실제로 이미지를 로드하지 않으므로 HTMLImageElement.prototype의
  // complete/naturalWidth getter를 스텁해 "이미 캐시에서 로드된 이미지"를
  // 흉내낸다.
  it('treats an already-complete cached image as loaded without waiting for onLoad', () => {
    const completeSpy = vi
      .spyOn(HTMLImageElement.prototype, 'complete', 'get')
      .mockReturnValue(true)
    const widthSpy = vi
      .spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get')
      .mockReturnValue(100)

    render(<Avatar src="/cached.png" name="Jane Doe" data-testid="avatar" />)
    const img = screen.getByTestId('avatar').querySelector('img') as HTMLImageElement
    expect(img).not.toHaveAttribute('data-hidden')
    expect(screen.queryByText('JD')).not.toBeInTheDocument()

    completeSpy.mockRestore()
    widthSpy.mockRestore()
  })

  /*
   * 이미지 로드 실패: 폴백(이니셜)으로 되돌아가야 하고, 깨진 이미지가 잠깐이라도
   * 보여서는 안 된다 — status가 'error'가 되면 <img>는 숨는 게 아니라 렌더 자체가
   * 멈춘다.
   *
   * 최종 리뷰 minor: 이전 판은 `expect(img).toHaveAttribute('data-hidden', 'true')`로
   * 끝났는데, 그 시점의 img는 이미 언마운트돼 문서에서 떨어져 나간 노드다 — 거기서
   * 읽는 속성은 에러가 나기 *전에* 찍힌 값이라 에러 경로를 어떻게 바꿔도 실패하지
   * 않았다. 살아 있는 트리에 단언한다.
   */
  it('falls back to initials when the image fails to load', () => {
    render(<Avatar src="/broken.png" name="Jane Doe" data-testid="avatar" />)
    const avatar = screen.getByTestId('avatar')
    const img = avatar.querySelector('img') as HTMLImageElement

    fireEvent.error(img)

    expect(screen.getByText('JD')).toBeInTheDocument()
    // 잡아둔 참조가 왜 못 미더운지를 그대로 고정해둔다.
    expect(img.isConnected).toBe(false)
    // 지금 화면에 있는 것: img는 없고 폴백만 있다.
    expect(avatar.querySelector('img')).toBeNull()
    // 접근 가능한 이름은 이제 폴백 컨테이너가 낸다(img의 alt가 아니라).
    expect(screen.getByRole('img', { name: 'Jane Doe' })).toBe(avatar)
  })

  // 로드 완료 전(opacity: 0으로만 시각적으로 숨겨져 있을 뿐 접근성 트리에는 그대로
  // 남는 시점)에 img가 폴백 컨테이너와 같은 accessible name을 동시에 노출하면
  // 스크린리더가 "Jane Doe"를 두 번 읽는다 — img 쪽이 이 구간에서 aria-hidden인지
  // 확인한다(수정 전 코드에서는 이 값이 없어 role=img 쿼리가 두 매치로 실패했다).
  it('hides the not-yet-loaded img from assistive tech so the name is not announced twice', () => {
    render(<Avatar src="/me.png" name="Jane Doe" data-testid="avatar" />)
    const img = screen.getByTestId('avatar').querySelector('img') as HTMLImageElement
    expect(img).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getAllByRole('img', { name: 'Jane Doe' })).toHaveLength(1)
  })

  it('falls back to a default person icon when neither name nor fallback is given', () => {
    render(<Avatar data-testid="avatar" />)
    const avatar = screen.getByTestId('avatar')
    expect(avatar.querySelector('svg')).not.toBeNull()
  })

  it('renders a custom fallback node instead of initials when provided', () => {
    render(<Avatar name="Jane Doe" fallback={<span data-testid="custom-fallback">JD!</span>} />)
    expect(screen.getByTestId('custom-fallback')).toBeInTheDocument()
  })

  // name이 있을 때만 폴백 컨테이너에 role="img" + aria-label을 실어야 스크린리더가
  // 이니셜 글자를 그대로 읽는 대신 전체 이름을 읽는다. name이 없으면 그런 접근
  // 가능한 이름 자체가 없으므로 role을 씌우지 않는다.
  it('exposes name as the accessible name via role=img on the fallback container', () => {
    render(<Avatar name="Jane Doe" />)
    expect(screen.getByRole('img', { name: 'Jane Doe' })).toBeInTheDocument()
  })

  it('does not add role=img when no name is given', () => {
    render(<Avatar data-testid="avatar" />)
    expect(screen.getByTestId('avatar')).not.toHaveAttribute('role')
  })

  it('resets to the fallback when src changes to a different image', () => {
    const { rerender } = render(<Avatar src="/first.png" name="Jane Doe" data-testid="avatar" />)
    const img = screen.getByTestId('avatar').querySelector('img') as HTMLImageElement
    fireEvent.load(img)
    expect(img).not.toHaveAttribute('data-hidden')

    rerender(<Avatar src="/second.png" name="Jane Doe" data-testid="avatar" />)
    const nextImg = screen.getByTestId('avatar').querySelector('img') as HTMLImageElement
    expect(nextImg).toHaveAttribute('data-hidden', 'true')
  })

  it('defaults to size md', () => {
    render(<Avatar data-testid="avatar" name="Jane Doe" />)
    expect(screen.getByTestId('avatar')).toHaveAttribute('data-size', 'md')
  })

  it('reflects size in a data attribute', () => {
    render(<Avatar data-testid="avatar" size="xl" name="Jane Doe" />)
    expect(screen.getByTestId('avatar')).toHaveAttribute('data-size', 'xl')
  })

  it('marks isRound with a data attribute and actually applies full radius', () => {
    render(<Avatar data-testid="avatar" isRound name="Jane Doe" />)
    const avatar = screen.getByTestId('avatar')
    expect(avatar).toHaveAttribute('data-round', 'true')
    expect(getComputedStyle(avatar).borderRadius).toBe('var(--uikit-radius-full)')
  })

  it('lets a consumer class win over the internal size rule (Layer 2 — className override)', () => {
    render(<Avatar data-testid="avatar" className="consumer-override" name="Jane Doe" />)
    const avatar = screen.getByTestId('avatar')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 999px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(avatar).width).toBe('999px')
  })

  it('forwards ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Avatar ref={ref} name="Jane Doe" />)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('merges className after its own classes', () => {
    render(<Avatar data-testid="avatar" className="extra" name="Jane Doe" />)
    expect(screen.getByTestId('avatar').className).toMatch(/\bextra$/)
  })
})
