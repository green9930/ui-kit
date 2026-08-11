// 'use client' 없음 — Stack과 같은 이유(스펙 §2). Spacer는 스펙 §3 표에 asChild가
// 없다(Stack/Grid/Container/Center만 있다) — 순수 여백 하나뿐인 빈 엘리먼트라 시맨틱
// 태그를 고를 이유가 없다.

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './Spacer.module.css'

export type SpacerAxis = 'horizontal' | 'vertical' | 'both'

export interface SpacerProps extends HTMLAttributes<HTMLDivElement> {
  /** 고정 크기. 생략하면 flex 컨테이너 안에서 남은 공간을 전부 차지한다(`flex: 1`) */
  size?: SpaceToken
  /**
   * `size`가 있을 때 그 값을 적용할 축. 기본 'vertical' — Stack의 기본 방향(column)과
   * 맞춰, "그냥 Spacer 하나 놓으면" 세로 여백이 되게 했다. `size`가 없을 때는 이
   * prop이 아무 효과가 없다 — flex-grow는 부모의 주축을 따라가므로 axis를 몰라도
   * 알아서 맞는 방향으로 자란다(Spacer.module.css 주석 참고).
   */
  axis?: SpacerAxis
}

/**
 * 하드파트: size 없이 flex 컨테이너 밖(block 컨텍스트)에 놓이면 어떻게 되는가.
 * `flex: 1`은 flex 아이템에만 의미가 있으므로, 일반 block 상자에서는 아무 효과가
 * 없다 — 내용도 없고 명시적 치수도 없는 빈 div는 높이/폭이 0인 채로 사라진다.
 * 이걸 "정의 안 함"으로 남기지 않고 명시적으로 그렇게 두기로 했다: 억지로 기본
 * 치수(예: 1rem)를 박아 넣으면 그 값이 어디서도 정당화되지 않는 리터럴이 되고,
 * "남는 공간을 채운다"는 Spacer의 정의와도 모순된다(채울 공간이 없는 곳에서
 * 크기를 갖는 건 다른 컴포넌트의 역할이다). 그래서 flex 밖에서는 투명하게
 * 아무 일도 안 하는 빈 상자가 되는 것을 의도된 동작으로 문서화한다(Spacer.stories.tsx
 * 참고) — Stack/Grid 같은 flex/grid 컨테이너 안에서 쓰라는 게 계약이다.
 */
export const Spacer = forwardRef<HTMLDivElement, SpacerProps>(function Spacer(
  { size, axis = 'vertical', className, style, ...rest },
  ref,
) {
  const resolvedStyle = {
    ...style,
    ...(size === undefined ? {} : { '--uikit-spacer-size': spaceVar(size) }),
  } as CSSProperties

  return (
    <div
      ref={ref}
      // 순수 여백이라 스크린리더에 알릴 내용이 없다 — 소비자가 children을 굳이
      // 채워 넣는 드문 경우엔 aria-hidden을 rest로 덮어써 되돌릴 수 있다.
      aria-hidden="true"
      className={cx(styles.spacer, className)}
      style={resolvedStyle}
      data-axis={axis}
      data-sized={size !== undefined || undefined}
      {...rest}
    />
  )
})
