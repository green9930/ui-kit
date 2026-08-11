'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type LabelHTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Label.module.css'

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** 연결할 폼 컨트롤의 id. 네이티브 htmlFor와 동일하지만 다른 Tier 1 prop들과
   *  이름 규칙을 맞추기 위해 별도로 선언하지 않고 그대로 상속만 받는다 */
  htmlFor?: string
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 필수 입력 표식(*)을 시각적으로만 덧붙인다 */
  isRequired?: boolean
  /**
   * Label의 실제 disabled API다. isDisabled prop을 따로 만들지 않는 이유는 Label이
   * htmlFor로 외부 컨트롤을 가리킬 뿐 감싸지 않아 그 상태를 스스로 알 방법이 없기
   * 때문이다 — 대신 소비자(또는 나중의 FormField)가 폼 컨트롤의 disabled 상태를
   * 그대로 여기 얹는다. TS는 어차피 data-*를 항상 허용하지만, 여기 선언해둬야
   * autodocs와 생성된 .d.ts에 이 API가 드러난다.
   */
  'data-disabled'?: boolean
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
