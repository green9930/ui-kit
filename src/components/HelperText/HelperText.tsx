'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './HelperText.module.css'

export type HelperTextProps = HTMLAttributes<HTMLParagraphElement>

/**
 * Label과의 시각적 구분을 색으로 내지 않는다 — `--uikit-color-fg-subtle`이 삭제된
 * 이유(그레이 램프에 AA를 통과하는 세 번째 텍스트 색이 없음)와 같은 결정이다.
 * `fg-muted` + `font-size-xs`만으로 구분한다. variant/size/colorScheme을 열지 않는
 * 것도 §4-2 표를 그대로 따른 것 — 보조 설명 문구는 강조 축이 필요 없다.
 */
export const HelperText = forwardRef<HTMLParagraphElement, HelperTextProps>(
  function HelperText({ className, children, ...rest }, ref) {
    return (
      <p ref={ref} className={cx(styles.helperText, className)} {...rest}>
        {children}
      </p>
    )
  },
)
