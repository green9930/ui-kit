import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Image } from './Image'
import '../../styles/tokens.css'

describe('Image', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders an img with the given src and alt', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    expect(img).toHaveAttribute('src', '/photo.jpg')
    expect(img).toHaveAttribute('alt', '풍경 사진')
  })

  it('defaults loading to lazy', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img')
    expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('honours an explicit loading value', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" loading="eager" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img')
    expect(img).toHaveAttribute('loading', 'eager')
  })

  // data-fit은 img에만 있으면 된다 — .img:where([data-fit=...])만 그 값을 읽고,
  // wrapper(.image)에는 그걸 읽는 CSS 규칙이 없다. 리뷰 라운드 1 M13 이전에는
  // wrapper에도 죽은 data-fit을 얹어놓고 이 테스트가 그 죽은 속성을 그대로
  // 고정시키고 있었다 — 이제 img 쪽 하나만 검증한다.
  it('defaults fit to cover on the img', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img')
    expect(img).toHaveAttribute('data-fit', 'cover')
  })

  it('reflects a custom fit in a data attribute on the img', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" fit="contain" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img')
    expect(img).toHaveAttribute('data-fit', 'contain')
  })

  it('does not put a dead data-fit attribute on the wrapper', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" data-testid="image" />)
    expect(screen.getByTestId('image')).not.toHaveAttribute('data-fit')
  })

  it('does not render a fallback while loading or once loaded', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" fallback="broken" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    expect(screen.queryByText('broken')).not.toBeInTheDocument()
    fireEvent.load(img)
    expect(screen.queryByText('broken')).not.toBeInTheDocument()
  })

  it('shows the fallback once the image fails to load', () => {
    render(<Image src="/broken.jpg" alt="풍경 사진" fallback="이미지를 불러올 수 없음" />)
    const img = screen.getByRole('img', { hidden: true }) as HTMLImageElement
    fireEvent.error(img)
    expect(screen.getByText('이미지를 불러올 수 없음')).toBeInTheDocument()
  })

  // Avatar가 겪은 이중 발화 버그의 재발을 막는 회귀 테스트다. fallback이 보이는
  // 동안 img는 접근성 트리에서 완전히 빠져야 하고, alt로 낸 이름은 오직 fallback을
  // 감싼 컨테이너의 role=img를 통해서만 한 번 노출돼야 한다.
  it('hides the failed img from assistive tech and exposes the name once via the fallback container', () => {
    render(<Image src="/broken.jpg" alt="풍경 사진" fallback="X" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    fireEvent.error(img)
    expect(img).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getAllByRole('img', { name: '풍경 사진' })).toHaveLength(1)
  })

  // 리뷰 라운드 1 M4 — fallback 콘텐츠 자체도 항상 aria-hidden이어야 한다. alt가
  // 있을 때는 이름이 이미 wrapper의 role=img+aria-label에서 나오므로, fallback
  // 콘텐츠("X")를 또 노출하면 이중 발화가 된다. getByRole 위 assertion은 "img라는
  // 이름이 한 번 노출된다"까지만 보므로, fallback 텍스트 노드 자체가 접근성
  // 트리에서 실제로 빠졌는지는 별도로 확인한다.
  it('hides the fallback content itself from assistive tech, not just the failed img', () => {
    render(<Image src="/broken.jpg" alt="풍경 사진" fallback="X" />)
    const img = screen.getByRole('img', { hidden: true }) as HTMLImageElement
    fireEvent.error(img)
    expect(screen.getByText('X')).toHaveAttribute('aria-hidden', 'true')
  })

  it('does not add role=img to the wrapper when alt is empty (decorative), even after failure', () => {
    render(<Image src="/broken.jpg" alt="" fallback="X" data-testid="image" />)
    const wrapper = screen.getByTestId('image')
    const img = wrapper.querySelector('img') as HTMLImageElement
    fireEvent.error(img)
    expect(wrapper).not.toHaveAttribute('role')
  })

  // 이 테스트가 M4의 실제 회귀 지점이다 — 수정 전에는 alt=""(장식용)일 때
  // `aria-hidden={alt ? true : undefined}`가 undefined로 떨어져 fallback 콘텐츠가
  // 그대로 노출됐다. 장식용으로 선언된 이미지는 로드에 실패해도 계속 조용해야 한다.
  it('keeps a decorative (alt="") image silent even after it fails and shows a fallback', () => {
    render(<Image src="/broken.jpg" alt="" fallback="깨진 이미지 아이콘" data-testid="image" />)
    // alt=""는 implicit role을 presentation으로 만들어 getByRole('img')로는 찾을 수
    // 없다 — 그래서 컨테이너에서 직접 img를 꺼낸다.
    const img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    fireEvent.error(img)
    const fallbackText = screen.getByText('깨진 이미지 아이콘')
    expect(fallbackText).toHaveAttribute('aria-hidden', 'true')
  })

  // fallback이 없으면 네이티브 <img>의 기본 실패 동작(alt 텍스트 노출)에 맡긴다 —
  // img를 감추거나 걷어내면 아무 대체 정보도 남지 않는다.
  it('keeps the native img visible and accessible on failure when no fallback is given', () => {
    render(<Image src="/broken.jpg" alt="풍경 사진" data-testid="image" />)
    const img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    fireEvent.error(img)
    expect(img).not.toHaveAttribute('aria-hidden')
    expect(img).not.toHaveAttribute('data-hidden')
  })

  // 브라우저 캐시 히트로 mount 시점에 이미 완료된 이미지 보정 — Avatar와 동일한 근거.
  it('treats an already-complete cached image as loaded without waiting for onLoad', () => {
    const completeSpy = vi
      .spyOn(HTMLImageElement.prototype, 'complete', 'get')
      .mockReturnValue(true)
    const widthSpy = vi
      .spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get')
      .mockReturnValue(100)

    render(<Image src="/cached.jpg" alt="풍경 사진" fallback="broken" data-testid="image" />)
    expect(screen.queryByText('broken')).not.toBeInTheDocument()

    completeSpy.mockRestore()
    widthSpy.mockRestore()
  })

  it('resets to loading when src changes to a different image', () => {
    const { rerender } = render(
      <Image src="/first.jpg" alt="풍경 사진" fallback="broken" data-testid="image" />,
    )
    let img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    fireEvent.error(img)
    expect(screen.getByText('broken')).toBeInTheDocument()

    rerender(<Image src="/second.jpg" alt="풍경 사진" fallback="broken" data-testid="image" />)
    expect(screen.queryByText('broken')).not.toBeInTheDocument()
    img = screen.getByTestId('image').querySelector('img') as HTMLImageElement
    expect(img).toHaveAttribute('src', '/second.jpg')
  })

  it('lets a consumer class win over the internal fit rule (Layer 2 — className override)', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" className="consumer-override" data-testid="image" />)
    const wrapper = screen.getByTestId('image')
    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-override { width: 321px; }`
    document.head.appendChild(consumerStyle)
    expect(getComputedStyle(wrapper).width).toBe('321px')
  })

  it('forwards ref to the wrapper span', () => {
    const ref = createRef<HTMLSpanElement>()
    render(<Image ref={ref} src="/photo.jpg" alt="풍경 사진" />)
    expect(ref.current).toBeInstanceOf(HTMLSpanElement)
  })

  it('merges className after its own classes', () => {
    render(<Image src="/photo.jpg" alt="풍경 사진" className="extra" data-testid="image" />)
    expect(screen.getByTestId('image').className).toMatch(/\bextra$/)
  })
})
