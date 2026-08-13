// 'use client' 없음 — Card와 같은 이유(스펙 §5).
// Card/CardHeader/CardFooter를 import하지 않는다(CardHeader.tsx 상단 주석 참고).

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './CardBody.module.css'

export interface CardBodyProps extends HTMLAttributes<HTMLDivElement> {
  /** 안쪽 여백. 토큰 키만 받는다. 미지정이면 이 커스텀 프로퍼티를 아예 선언하지
   *  않아 CSS 폴백인 --uikit-card-padding으로 떨어진다 */
  padding?: SpaceToken
  /** 자식 엘리먼트를 대신 렌더링한다 */
  asChild?: boolean
}

/**
 * 구분선이 없다 — 위아래 경계는 CardHeader와 CardFooter가 각자 자기 쪽에 그린다.
 * 양쪽이 다 그리면 헤더 없는 카드에서 본문 위에만 선이 뜨거나 선이 겹쳐 2px가 된다.
 */
export const CardBody = forwardRef<HTMLDivElement, CardBodyProps>(function CardBody(
  { padding, asChild = false, className, style, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  // `padding === undefined` 판별 이유는 CardHeader와 같다.
  const resolvedStyle = {
    ...style,
    ...(padding === undefined ? {} : { '--uikit-card-body-padding': spaceVar(padding) }),
  } as CSSProperties

  return (
    <Component ref={ref} className={cx(styles.body, className)} style={resolvedStyle} {...rest}>
      {children}
    </Component>
  )
})
