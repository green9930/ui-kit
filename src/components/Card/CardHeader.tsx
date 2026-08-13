// 'use client' 없음 — Card와 같은 이유(스펙 §5).
//
// Card/CardBody/CardFooter를 import하지 않는다. 네 컴포넌트는 서로를 전혀 참조하지
// 않고 각자 배럴에 named export로 올라간다(스펙 §2-5) — `Card.Header` 닷 표기를 쓰면
// forwardRef 객체에 프로퍼티가 붙어 번들러가 하위를 트리셰이킹하지 못한다.

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './CardHeader.module.css'

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  /** 안쪽 여백. 토큰 키만 받는다(Container의 padding과 같은 방식). 미지정이면 이
   *  커스텀 프로퍼티를 아예 선언하지 않아 CSS 폴백인 --uikit-card-padding으로 떨어진다 */
  padding?: SpaceToken
  /** 본문과 나누는 아래쪽 구분선. 기본 참 — 구분선이 없는 헤더는 CardBody 안의
   *  Heading과 렌더 결과가 같아져 CardHeader를 쓸 이유가 사라진다(스펙 §2-3).
   *  이 컴포넌트가 존재하는 값은 여백 + 구분선이다 */
  divider?: boolean
  /** 자식 엘리먼트를 대신 렌더링한다. `<CardHeader asChild><header>…` */
  asChild?: boolean
}

export const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(function CardHeader(
  { padding, divider = true, asChild = false, className, style, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  // `padding === undefined`로 판별한다. `if (padding)`은 0을 falsy로 걸러내
  // `padding={0}`(여백 없음)과 미지정(기본 --uikit-card-padding)을 구분하지 못한다.
  const resolvedStyle = {
    ...style,
    ...(padding === undefined ? {} : { '--uikit-card-header-padding': spaceVar(padding) }),
  } as CSSProperties

  return (
    <Component
      ref={ref}
      className={cx(styles.header, className)}
      style={resolvedStyle}
      data-divider={divider ? undefined : 'false'}
      {...rest}
    >
      {children}
    </Component>
  )
})
