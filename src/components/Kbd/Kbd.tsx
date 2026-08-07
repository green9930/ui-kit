import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './Kbd.module.css'

/** Kbd는 sm/md 두 단계만 갖는다(§4-3) — 공통 Size(sm/md/lg)를 그대로 재사용하지
 *  않고 좁혀 선언한다. 키캡은 짧은 한두 글자용이라 lg 단계 수요가 스펙에서
 *  빠졌다. */
export type KbdSize = 'sm' | 'md'

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  /** 크기 단계. 기본 'sm' — 본문 속에 흐르며 다른 텍스트 사이에 끼는 용도가
   *  가장 흔해 더 작은 쪽을 기본으로 둔다 */
  size?: KbdSize
}

/**
 * asChild는 갖지 않는다(스펙 §4-2 2026-08-07 판정) — 구조적으로는 가능하지만
 * 지금 바꿀 이유가 마땅치 않고, npm 공개 배포라 한번 내보낸 API는 영원히 지원해야
 * 한다. 나중에 여는 건 비파괴적이지만 지금 여는 건 되돌릴 수 없는 결정이라 미룬다.
 * 렌더 대상 태그가 항상 <kbd> 하나뿐이라 ElementType 캐스트도 더는 필요 없다.
 */
export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(
  { size = 'sm', className, children, ...rest },
  ref,
) {
  return (
    <kbd ref={ref} className={cx(styles.kbd, className)} data-size={size} {...rest}>
      {children}
    </kbd>
  )
})
