import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import styles from './Kbd.module.css'

/** Kbd는 sm/md 두 단계만 갖는다(§4-3) — 공통 Size(sm/md/lg)를 그대로 재사용하지
 *  않고 좁혀 선언한다. 키캡은 짧은 한두 글자용이라 lg 단계 수요가 스펙에서
 *  빠졌다. */
export type KbdSize = 'sm' | 'md'

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  /** 크기 단계. 기본 'sm' — 본문 속에 흐르며 다른 텍스트 사이에 끼는 용도가
   *  가장 흔해 더 작은 쪽을 기본으로 둔다 */
  size?: KbdSize
  /** 자식 엘리먼트를 대신 렌더링한다 */
  asChild?: boolean
}

export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(
  { size = 'sm', asChild = false, className, children, ...rest },
  ref,
) {
  // Button/Link와 동일한 이유의 ElementType 캐스트.
  const Component: ElementType = asChild ? Slot : 'kbd'

  return (
    <Component ref={ref} className={cx(styles.kbd, className)} data-size={size} {...rest}>
      {children}
    </Component>
  )
})
