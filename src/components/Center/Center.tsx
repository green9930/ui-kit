// 'use client' 없음 — Stack과 같은 이유(스펙 §2).

import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import '../../styles/tokens.css'
import styles from './Center.module.css'

export interface CenterProps extends HTMLAttributes<HTMLDivElement> {
  /** display: inline-flex로 전환한다(기본은 flex) */
  inline?: boolean
  /** 자식 엘리먼트를 대신 렌더링한다 */
  asChild?: boolean
}

/**
 * 값을 받지 않는 컴포넌트다(inline은 boolean 하나뿐) — 그래서 이 컴포넌트에는
 * gap 같은 커스텀 프로퍼티 메커니즘이 등장하지 않는다. Stack에 `align="center"
 * justify="center"`를 주는 것과 결과는 같지만, "그냥 가운데 정렬만 하고 싶다"는
 * 흔한 의도를 매번 두 prop으로 적지 않게 하는 게 존재 이유다.
 */
export const Center = forwardRef<HTMLDivElement, CenterProps>(function Center(
  { inline = false, asChild = false, className, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  return (
    <Component
      ref={ref}
      className={cx(styles.center, className)}
      data-inline={inline || undefined}
      {...rest}
    >
      {children}
    </Component>
  )
})
