'use client'

// 이 파일은 모듈 최상위에서 forwardRef를 호출한다. React 패키지의 react-server
// 진입점(Server Component가 쓰는 조건부 export)에는 forwardRef가 없어서(실측 확인),
// Server Component가 이 파일을 import하면 그 지점에서 바로 터진다. 클라이언트 경계를
// 컴포넌트가 직접 선언해 소비자가 자기 파일에 'use client'를 붙여 우회할 필요를 없앤다.

import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Badge.module.css'

/** Button의 variant 축과 이름은 같지만 구성이 다르다(link가 없고 subtle이 있다) —
 *  Badge/Tag가 공유하는 별도 축이라 Variant를 재사용하지 않고 새로 선언한다. */
export type BadgeVariant = 'solid' | 'subtle' | 'outline'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** 시각적 강조 단계. 기본 'subtle' — Badge는 CTA가 아니라 상태 표식이라 Button처럼
   *  solid를 기본으로 두면 과하게 튄다 */
  variant?: BadgeVariant
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 완전히 둥근 pill 모양으로 만든다(기본은 크기별 radius) */
  isRound?: boolean
  /** 자식 엘리먼트를 대신 렌더링한다 */
  asChild?: boolean
}

/**
 * Badge는 읽기 전용 상태 표식이다(§4-3 결정) — 클릭도, 제거도 없다. 그래서 Button/Link와
 * 달리 :hover/:active/:focus-visible 규칙이 CSS에 없다. 네이티브로 포커스를 받지 않는
 * <span>이라 focus-visible을 흉내내는 것도 의미가 없다(asChild로 소비자가 포커서블한
 * 엘리먼트를 넣으면 그 엘리먼트 자신의 스타일이 책임진다).
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  {
    variant = 'subtle',
    size = 'md',
    colorScheme = 'primary',
    isRound = false,
    asChild = false,
    className,
    children,
    ...rest
  },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'span'

  return (
    <Component
      ref={ref}
      className={cx(styles.badge, className)}
      data-variant={variant}
      data-size={size}
      data-scheme={colorScheme}
      data-round={isRound || undefined}
      {...rest}
    >
      {children}
    </Component>
  )
})
