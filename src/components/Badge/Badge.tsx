'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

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
