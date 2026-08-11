// 'use client'를 붙이지 않는다 — Stack은 forwardRef 말고는 훅도 상태도 없어(스펙
// §2, verify-use-client.mjs 헤더) Server Component에서 그대로 렌더된다. asChild
// 경로(Slot)도 composeRefs가 합칠 ref가 없을 때 undefined를 반환하도록 이미
// 고쳐졌으므로(src/utils/Slot.tsx) Flight 직렬화가 던지지 않는다.

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './Stack.module.css'

export type StackDirection = 'row' | 'column'
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline'
export type StackJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'

export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  /** 주축 방향. 기본 'column' */
  direction?: StackDirection
  /** 자식 사이 간격. 토큰 키만 받는다(자유 값 금지, 스펙 §1) */
  gap?: SpaceToken
  /** 교차축 정렬 */
  align?: StackAlign
  /** 주축 정렬 */
  justify?: StackJustify
  /** 줄바꿈 허용 */
  wrap?: boolean
  /** 자식 엘리먼트를 대신 렌더링한다. `<Stack asChild><ul>…</ul></Stack>`처럼 시맨틱
   *  태그를 고를 수 있게 한다 — 레이아웃 컴포넌트에서 특히 값진 이유는 스펙 §2 참고 */
  asChild?: boolean
}

export const Stack = forwardRef<HTMLDivElement, StackProps>(function Stack(
  { direction = 'column', gap, align, justify, wrap = false, asChild = false, className, style, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  // gap={0}과 gap 미지정은 다르다 — 0은 --uikit-space-0(=0)을 명시적으로 선언하고,
  // 미지정은 변수 자체를 선언하지 않아 CSS의 `gap: var(--uikit-stack-gap, 0)` 폴백이
  // 대신 적용된다. `gap === undefined`로 분기해야지 `if (gap)`을 쓰면 0이 falsy라
  // "선언 안 함" 쪽으로 잘못 떨어진다.
  const resolvedStyle = {
    ...style,
    ...(gap === undefined ? {} : { '--uikit-stack-gap': spaceVar(gap) }),
  } as CSSProperties

  return (
    <Component
      ref={ref}
      className={cx(styles.stack, className)}
      style={resolvedStyle}
      data-direction={direction}
      data-align={align}
      data-justify={justify}
      data-wrap={wrap || undefined}
      {...rest}
    >
      {children}
    </Component>
  )
})
