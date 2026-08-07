import {
  forwardRef,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
} from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import type { FontWeight } from '../../types'
import styles from './Heading.module.css'

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

/**
 * Text의 TextSize(xs~xl)보다 두 단계 더 크다 — 제목은 본문보다 큰 시각적 정체성이
 * 필요해서다. Text와 별도 타입으로 두는 이유도 같다: 두 컴포넌트는 서로를 import할 수
 * 없으므로(Tier 1 규약) 값이 겹치더라도 각자 선언한다.
 */
export type HeadingSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl'

/**
 * level(시맨틱 문서 구조) → size(시각) 기본 매핑. size를 명시하지 않으면 여기서
 * 파생한다. level과 size를 분리해 "h2인데 작게 보여야 하는" 요구에서도 접근성
 * 트리(heading depth)를 깨뜨리지 않을 수 있다 — size만 다시 지정하면 된다.
 */
const SIZE_FROM_LEVEL: Record<HeadingLevel, HeadingSize> = {
  1: '4xl',
  2: '3xl',
  3: '2xl',
  4: 'xl',
  5: 'lg',
  6: 'md',
}

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** 문서 구조상의 시맨틱 레벨(h1~h6). 시각 크기와 분리되어 있으므로 항상 명시한다 */
  level: HeadingLevel
  /** 시각 크기. 생략하면 level에서 파생한다 */
  size?: HeadingSize
  /** 글자 무게 */
  weight?: FontWeight
  /** 줄 수 제한. Text와 동일하게 -webkit-line-clamp 하나로 처리한다 */
  truncate?: number
  /** 자식 엘리먼트를 대신 렌더링한다(레벨은 그대로 유지하고 태그만 바꿀 때는 asChild보다
   *  className/style로 시각만 바꾸는 편을 권장한다 — asChild는 태그 자체를 바꾼다) */
  asChild?: boolean
}

export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
  {
    level,
    size,
    weight,
    truncate,
    asChild = false,
    className,
    style,
    children,
    ...rest
  },
  ref,
) {
  const resolvedSize = size ?? SIZE_FROM_LEVEL[level]

  // Button/Link와 동일한 이유로 ElementType 캐스트를 쓴다. asChild가 아니면 level이
  // 그대로 태그를 결정한다 — size는 별도 data-attribute로만 시각에 반영된다.
  const Component: ElementType = asChild ? Slot : (`h${level}` as ElementType)

  const truncateStyle: CSSProperties | undefined =
    truncate !== undefined
      ? ({ ...style, '--uikit-text-line-clamp': truncate } as CSSProperties)
      : style

  return (
    <Component
      ref={ref}
      className={cx(styles.heading, className)}
      style={truncateStyle}
      data-size={resolvedSize}
      data-weight={weight}
      data-truncate={truncate !== undefined || undefined}
      {...rest}
    >
      {children}
    </Component>
  )
})
