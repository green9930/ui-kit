import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import styles from './VisuallyHidden.module.css'

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLElement> {
  /** 자기 엘리먼트(기본 span) 대신 자식 엘리먼트에 클립 스타일을 얹는다 —
   *  예: 네이티브 <button>을 시각적으로는 숨기되 포커스는 그대로 받게 한다 */
  asChild?: boolean
}

/**
 * §4-5 표는 asChild 하나만 명시한다. 그렇다고 asChild 전용(Icon처럼 자기 렌더
 * 경로가 없는 컴포넌트)은 아니다 — Icon의 §4-3 행은 "asChild 전용"이라고 못박혀
 * 있지만 VisuallyHidden 행은 그런 표시가 없다. 그래서 Badge/Link/Button과 같은
 * "기본은 자기 엘리먼트(span), asChild면 자식에 위임" 이중 모드로 구현한다 —
 * 소비자가 시각적으로 감춘 새 span 하나를 더 만들 수도 있고, 이미 있는 포커서블
 * 엘리먼트(예: 스킵 링크의 <a>) 위에 그대로 얹을 수도 있다.
 *
 * 클립 기법은 Switch/Checkbox가 네이티브 input을 숨길 때 쓰는 것과 동일하다
 * (VisuallyHidden.module.css 참고) — display:none/visibility:hidden이 아니라
 * position:absolute + clip이라 접근성 트리에는 남고, 포커서블한 내용이면 포커스도
 * 그대로 받는다.
 */
export const VisuallyHidden = forwardRef<HTMLElement, VisuallyHiddenProps>(function VisuallyHidden(
  { asChild = false, className, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'span'

  return (
    <Component ref={ref} className={cx(styles.visuallyHidden, className)} {...rest}>
      {children}
    </Component>
  )
})
