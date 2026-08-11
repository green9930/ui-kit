// Slot은 asChild 경로의 크래시 트리거였다 — forwardRef와는 무관했다. cloneElement로
// 자식에 ref: composeRefs(...)를 항상 넘겼는데 그 값이 함수라 절대 null이 아니었고,
// Flight 서버는 ref가 붙은 엘리먼트를 직렬화하는 순간 "Refs cannot be used in Server
// Components"로 던졌다(실측 확인). 이제 composeRefs는 합성할 ref가 없으면 undefined를
// 반환해 이 경로 자체가 사라졌다(아래 참고) — 그래서 'use client'를 뗀다. Slot이 쓰는
// 훅은 useMemo뿐이고, 이는 react-server 빌드에도 있다(forwardRef도 마찬가지다 —
// forwardRef 자체가 경계를 요구한 적은 없었다, 실측 확인). Slot을 import하는 Tier 1
// 컴포넌트 5개(Link/Button/Icon/Badge/VisuallyHidden)는 각자 'use client'를 갖고
// 있으므로 이 변경으로 영향받지 않는다.

import {
  cloneElement,
  forwardRef,
  isValidElement,
  useMemo,
  version,
  type AllHTMLAttributes,
  type CSSProperties,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react'
import { cx } from './cx'

export interface SlotProps extends AllHTMLAttributes<HTMLElement> {
  children?: ReactNode
}

type AnyProps = Record<string, unknown>

type RefCleanup = () => void

function setRef<T>(ref: Ref<T> | undefined, value: T | null): RefCleanup | void {
  if (typeof ref === 'function') {
    return ref(value) as RefCleanup | void
  } else if (ref) {
    ;(ref as MutableRefObject<T | null>).current = value
  }
}

/**
 * React 19는 ref 콜백이 반환한 값을 정리(cleanup) 함수로 취급해, 언마운트 시
 * 그 함수를 호출하고 콜백을 다시 null로 호출하지 않는다. 합성된 콜백도 같은
 * 규약을 지켜야 한다 — 그러지 않으면 새 스타일 ref의 cleanup이 사라진다.
 * 일부 ref만 cleanup을 반환하는 혼합 상황에서는, 합성 cleanup 실행 시
 * cleanup이 없는 ref들도 setRef(ref, null)로 직접 정리해준다.
 *
 * 합성할 ref가 하나도 없으면(둘 다 undefined/null) undefined를 반환한다. React의
 * cloneElement는 config.ref !== undefined일 때만 자식의 기존 ref를 덮어쓰므로,
 * 여기서 undefined를 돌려주면 자식의 원래 ref(Server Component에서는 애초에 ref가
 * 없으므로 null)가 그대로 유지되고 Flight 직렬화가 "Refs cannot be used in Server
 * Components"로 던지지 않는다. ref가 하나라도 있으면 지금과 동일하게 합성한다 —
 * 이 분기 하나를 제외하면 아래 로직은 변경 전과 완전히 같다.
 */
// 테스트에서 직접 케이스 매트릭스를 검증하기 위해 export한다 — index.ts는 이 이름을
// 재export하지 않으므로 공개 API 표면에는 나타나지 않는다(패키지 소비자는 Slot만 본다).
export function composeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  const refsToCompose = refs.filter((ref): ref is Ref<T> => ref != null)
  if (refsToCompose.length === 0) return undefined

  return (node: T) => {
    const cleanups = refsToCompose.map((ref) => setRef(ref, node))

    if (cleanups.some((cleanup) => typeof cleanup === 'function')) {
      return () => {
        cleanups.forEach((cleanup, index) => {
          if (typeof cleanup === 'function') {
            cleanup()
          } else {
            setRef(refsToCompose[index], null)
          }
        })
      }
    }
  }
}

/**
 * React 19는 ref를 props에 담고, React 18은 엘리먼트에 직접 담는다.
 * 19에서 element.ref에 접근하면 deprecation 경고가 나므로 버전으로 분기한다.
 */
function getElementRef(element: ReactElement): Ref<unknown> | undefined {
  const major = Number.parseInt(version.split('.')[0], 10)
  if (major >= 19) {
    return (element.props as { ref?: Ref<unknown> }).ref
  }
  return (element as unknown as { ref?: Ref<unknown> }).ref
}

function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...slotProps }

  for (const key of Object.keys(childProps)) {
    if (key === 'ref' || key === 'key') continue

    const slotValue = slotProps[key]
    const childValue = childProps[key]

    if (/^on[A-Z]/.test(key)) {
      if (typeof slotValue === 'function' && typeof childValue === 'function') {
        merged[key] = (...args: unknown[]) => {
          ;(childValue as (...a: unknown[]) => void)(...args)
          ;(slotValue as (...a: unknown[]) => void)(...args)
        }
      } else {
        merged[key] = childValue ?? slotValue
      }
      continue
    }

    if (key === 'className') {
      merged[key] = cx(slotValue as string, childValue as string)
      continue
    }

    if (key === 'style') {
      merged[key] = {
        ...(slotValue as CSSProperties),
        ...(childValue as CSSProperties),
      }
      continue
    }

    merged[key] = childValue
  }

  return merged
}

export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  forwardedRef,
) {
  // children이 유효한 엘리먼트가 아닐 수 있어 조기 반환하고 싶지만, 훅 호출 순서는
  // 렌더마다 같아야 하므로 값 계산과 훅을 먼저 두고 반환은 그 아래로 내린다.
  const child = isValidElement(children) ? (children as ReactElement<AnyProps>) : null
  const childRef = child ? (getElementRef(child) as Ref<HTMLElement>) : undefined

  // forwardedRef와 childRef가 그대로면 같은 값을 재사용한다. composeRefs가 렌더마다
  // 새 클로저를 반환하면 React가 이전 ref를 detach하고 새 ref로 reattach하는데, React 19에서
  // cleanup을 반환하는 소비자 ref라면 부모가 리렌더될 때마다 cleanup과 setup이 불필요하게 재실행된다.
  // useCallback이 아니라 useMemo를 쓴다 — composeRefs는 이제 함수뿐 아니라 undefined도
  // 반환할 수 있는데, useCallback<T extends Function>은 그 타입을 받지 못한다. useMemo는
  // 반환값의 타입을 가리지 않고, useCallback(fn, deps)와 동일하게 useMemo(() => fn, deps)로
  // 구현되어 있어 메모이제이션 계약은 그대로다 — 둘 다 react-server 빌드에 있다.
  const ref = useMemo(() => composeRefs(forwardedRef, childRef), [forwardedRef, childRef])

  if (!child) return null

  return cloneElement(child, {
    ...mergeProps(slotProps as AnyProps, child.props),
    ref,
  } as AnyProps)
})
