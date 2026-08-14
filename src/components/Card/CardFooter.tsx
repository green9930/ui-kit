// 'use client' 없음 — Card와 같은 이유(스펙 §5).
// Card/CardHeader/CardBody를 import하지 않는다(CardHeader.tsx 상단 주석 참고).

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './CardFooter.module.css'

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  /** 안쪽 여백. 토큰 키만 받는다. 미지정이면 이 커스텀 프로퍼티를 아예 선언하지
   *  않아 CSS 폴백인 --uikit-card-padding으로 떨어진다 */
  padding?: SpaceToken
  /** 본문과 나누는 위쪽 구분선. 기본 참 — CardHeader와 같은 이유(스펙 §2-3) */
  divider?: boolean
  /** 자식 엘리먼트를 대신 렌더링한다. `<CardFooter asChild><footer>…` */
  asChild?: boolean
}

export const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(function CardFooter(
  { padding, divider = true, asChild = false, className, style, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  // `padding === undefined` 판별 이유는 CardHeader와 같다.
  const resolvedStyle = {
    ...style,
    ...(padding === undefined ? {} : { '--uikit-card-footer-padding': spaceVar(padding) }),
  } as CSSProperties

  return (
    <Component
      ref={ref}
      className={cx(styles.footer, className)}
      style={resolvedStyle}
      data-divider={divider ? undefined : 'false'}
      {...rest}
    >
      {children}
    </Component>
  )
})
