'use client'

// 이 파일은 모듈 최상위에서 forwardRef를 호출한다. React 패키지의 react-server
// 진입점(Server Component가 쓰는 조건부 export)에는 forwardRef가 없어서(실측 확인),
// Server Component가 이 파일을 import하면 그 지점에서 바로 터진다. 클라이언트 경계를
// 컴포넌트가 직접 선언해 소비자가 자기 파일에 'use client'를 붙여 우회할 필요를 없앤다.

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
