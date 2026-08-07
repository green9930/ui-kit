import { forwardRef, type LabelHTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { Size } from '../../types'
import styles from './Label.module.css'

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** 연결할 폼 컨트롤의 id. 네이티브 htmlFor와 동일하지만 다른 Tier 1 prop들과
   *  이름 규칙을 맞추기 위해 별도로 선언하지 않고 그대로 상속만 받는다 */
  htmlFor?: string
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 필수 입력 표식(*)을 시각적으로만 덧붙인다 */
  isRequired?: boolean
}

/**
 * 필수 표식은 시각 장치일 뿐이다 — "필수"라는 의미는 연결된 폼 컨트롤의
 * `required`/`aria-required`가 담당해야 한다. 마커에 별도 텍스트나 aria 속성을
 * 얹으면 스크린리더가 라벨 이름 뒤에 "별표(asterisk)"를 그대로 읽어버려 의미
 * 없는 잡음이 된다 — `aria-hidden`으로 접근성 트리에서 완전히 빼는 이유다.
 */
export const Label = forwardRef<HTMLLabelElement, LabelProps>(function Label(
  { size = 'md', isRequired = false, className, children, ...rest },
  ref,
) {
  return (
    <label
      ref={ref}
      className={cx(styles.label, className)}
      data-size={size}
      {...rest}
    >
      {children}
      {isRequired ? (
        <span className={styles.required} aria-hidden="true">
          {' '}
          *
        </span>
      ) : null}
    </label>
  )
})
