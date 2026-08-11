import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { composeRefs, Slot } from './Slot'

describe('Slot', () => {
  it('renders the child element instead of a wrapper', () => {
    const { container } = render(
      <Slot data-testid="slot">
        <a href="/x">이동</a>
      </Slot>,
    )
    expect(container.firstElementChild?.tagName).toBe('A')
  })

  it('merges className with the slot value first', () => {
    render(
      <Slot className="slot-class">
        <button className="child-class">확인</button>
      </Slot>,
    )
    expect(screen.getByRole('button')).toHaveClass('slot-class', 'child-class')
  })

  it('lets child style keys override slot style keys', () => {
    render(
      <Slot style={{ color: 'red', margin: '4px' }}>
        <button style={{ color: 'blue' }}>확인</button>
      </Slot>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveStyle({ color: 'rgb(0, 0, 255)', margin: '4px' })
  })

  it('calls both the child handler and the slot handler', async () => {
    const user = userEvent.setup()
    const calls: string[] = []
    render(
      <Slot onClick={() => calls.push('slot')}>
        <button onClick={() => calls.push('child')}>확인</button>
      </Slot>,
    )
    await user.click(screen.getByRole('button'))
    expect(calls).toEqual(['child', 'slot'])
  })

  it('lets non-handler child props win', () => {
    render(
      <Slot type="button" aria-label="slot-label">
        <button aria-label="child-label">확인</button>
      </Slot>,
    )
    const button = screen.getByRole('button', { name: 'child-label' })
    expect(button).toHaveAttribute('type', 'button')
  })

  it('sets both the slot ref and the child ref', () => {
    const slotRef = createRef<HTMLButtonElement>()
    const childRef = createRef<HTMLButtonElement>()
    render(
      <Slot ref={slotRef}>
        <button ref={childRef}>확인</button>
      </Slot>,
    )
    expect(slotRef.current).toBeInstanceOf(HTMLButtonElement)
    expect(slotRef.current).toBe(childRef.current)
  })

  it('calls a function ref for the child', () => {
    const fnRef = vi.fn()
    render(
      <Slot>
        <button ref={fnRef}>확인</button>
      </Slot>,
    )
    expect(fnRef).toHaveBeenCalledWith(expect.any(HTMLButtonElement))
  })

  it('runs a returned ref cleanup on unmount and still nulls out a sibling ref', () => {
    const cleanup = vi.fn()
    const childRef = (node: HTMLButtonElement | null) => {
      if (node) return cleanup
    }
    const slotRef = createRef<HTMLButtonElement>()
    const { unmount } = render(
      <Slot ref={slotRef}>
        <button ref={childRef}>확인</button>
      </Slot>,
    )
    expect(slotRef.current).toBeInstanceOf(HTMLButtonElement)

    unmount()

    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(slotRef.current).toBeNull()
  })

  it('returns null when the child is not a valid element', () => {
    const { container } = render(<Slot>그냥 문자열</Slot>)
    expect(container).toBeEmptyDOMElement()
  })

  it('does not detach and reattach a ref-cleanup callback on rerender', () => {
    const setup = vi.fn()
    const cleanup = vi.fn()
    const childRef = (node: HTMLButtonElement | null) => {
      if (!node) return
      setup()
      return cleanup
    }
    const slotRef = createRef<HTMLButtonElement>()
    const { rerender } = render(
      <Slot ref={slotRef} data-count={1}>
        <button ref={childRef}>확인</button>
      </Slot>,
    )
    expect(setup).toHaveBeenCalledTimes(1)
    expect(cleanup).not.toHaveBeenCalled()

    rerender(
      <Slot ref={slotRef} data-count={2}>
        <button ref={childRef}>확인</button>
      </Slot>,
    )

    expect(cleanup).not.toHaveBeenCalled()
    expect(setup).toHaveBeenCalledTimes(1)
  })
})

// composeRefs가 처리하는 모든 케이스를 변경 전에 못 박아 둔다 — Slot을 거치는 통합
// 테스트만으로는 "합성할 ref가 없을 때 무슨 값이 반환되는지" 같은 내부 계약을
// 직접 확인할 수 없어서, composeRefs를 직접 단위 테스트한다.
describe('composeRefs', () => {
  it('composes a forwarded (object) ref only, with no child ref', () => {
    const forwardedRef = createRef<HTMLElement>()
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(forwardedRef, undefined)
    expect(typeof composed).toBe('function')
    composed!(node)

    expect(forwardedRef.current).toBe(node)
  })

  it('composes a child (object) ref only, with no forwarded ref', () => {
    const childRef = createRef<HTMLElement>()
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(undefined, childRef)
    expect(typeof composed).toBe('function')
    composed!(node)

    expect(childRef.current).toBe(node)
  })

  it('composes a child (callback) ref only, with no forwarded ref', () => {
    const childRef = vi.fn()
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(undefined, childRef)
    composed!(node)

    expect(childRef).toHaveBeenCalledWith(node)
  })

  it('composes both refs when both are object refs', () => {
    const forwardedRef = createRef<HTMLElement>()
    const childRef = createRef<HTMLElement>()
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(forwardedRef, childRef)
    composed!(node)

    expect(forwardedRef.current).toBe(node)
    expect(childRef.current).toBe(node)
  })

  it('composes both refs when both are callback refs that return no cleanup', () => {
    const forwardedRef = vi.fn()
    const childRef = vi.fn()
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(forwardedRef, childRef)
    const result = composed!(node)

    expect(forwardedRef).toHaveBeenCalledWith(node)
    expect(childRef).toHaveBeenCalledWith(node)
    // 둘 다 cleanup을 반환하지 않았으니 합성 함수도 cleanup을 반환하지 않는다 —
    // React는 이 콜백을 구식(non-cleanup) ref로 취급해 언마운트 시 같은 콜백을 null로 재호출한다.
    expect(result).toBeUndefined()
  })

  it('returns a cleanup that runs both underlying cleanups when both callback refs return React 19 cleanups', () => {
    const forwardedCleanup = vi.fn()
    const childCleanup = vi.fn()
    const forwardedRef = vi.fn().mockReturnValue(forwardedCleanup)
    const childRef = vi.fn().mockReturnValue(childCleanup)
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(forwardedRef, childRef)
    const cleanup = composed!(node)
    expect(typeof cleanup).toBe('function')

    cleanup!()

    expect(forwardedCleanup).toHaveBeenCalledTimes(1)
    expect(childCleanup).toHaveBeenCalledTimes(1)
    // cleanup이 있는 ref는 setRef(ref, null)로 다시 불리지 않는다 — 자기 cleanup으로 정리됐다.
    expect(forwardedRef).toHaveBeenCalledTimes(1)
    expect(childRef).toHaveBeenCalledTimes(1)
  })

  it('mixes cleanup and non-cleanup callback refs: the non-cleanup one is nulled out directly', () => {
    const cleanup = vi.fn()
    const withCleanup = vi.fn().mockReturnValue(cleanup)
    const withoutCleanup = vi.fn()
    const node = document.createElement('div')

    const composed = composeRefs<HTMLElement>(withCleanup, withoutCleanup)
    const teardown = composed!(node)
    expect(typeof teardown).toBe('function')

    teardown!()

    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(withoutCleanup).toHaveBeenCalledTimes(2) // setup(node) + teardown(null)
    expect(withoutCleanup).toHaveBeenNthCalledWith(2, null)
    expect(withCleanup).toHaveBeenCalledTimes(1) // 자기 cleanup으로 정리됐으니 null로 재호출되지 않는다
  })

  it('returns undefined when neither ref is present, so cloneElement never sees a ref key', () => {
    // 변경 전에는 이 케이스에서도 항상 함수를 반환해 cloneElement가 매번 ref를 받았고,
    // 그 값이 함수라 절대 null이 아니어서 Flight 직렬화가 던졌다. 유일하게 허용된 차이가
    // 바로 이것이다 — 합성할 ref가 없으면 undefined를 반환해, cloneElement의
    // `config.ref !== undefined` 검사를 통과시키지 않는다(그래서 자식의 원래 ref가 유지된다).
    const composed = composeRefs<HTMLElement>(undefined, undefined)
    expect(composed).toBeUndefined()
  })

  it('renders through Slot with no ref key reaching the cloned child when neither ref is present', () => {
    // composeRefs 단위 테스트를 넘어, Slot을 실제로 렌더링해도 같은 계약이 지켜지는지
    // 확인한다: forwardedRef도 childRef도 없으면 자식은 평범하게 렌더되고, 이 경로에서
    // 크래시나 경고 없이 통과한다(Server Component 직렬화 실패의 원인이 바로 이 지점이었다).
    const { container } = render(
      <Slot data-testid="slot">
        <button>확인</button>
      </Slot>,
    )
    expect(container.firstElementChild?.tagName).toBe('BUTTON')
  })
})
