'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// (Icon은 asChild 여부와 무관하게 모든 렌더가 Slot을 탄다)
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type ElementType, type ReactElement, type SVGProps } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import type { IconSize } from '../../types'
import '../../styles/tokens.css'
import styles from './Icon.module.css'

export interface IconProps extends SVGProps<SVGSVGElement> {
  /** 아이콘 크기 단계. 기본 'md' */
  size?: IconSize
  /**
   * 정확히 하나의 svg 엘리먼트. Icon은 자기 자신의 DOM을 만들지 않고 이 svg를
   * 클론해 크기·색만 통일한다 — asChild 토글이 따로 없는 이유가 이거다. Icon의
   * 모든 렌더 경로가 이미 "asChild 방식"이라 켜고 끌 스위치 자체가 의미 없다.
   */
  children: ReactElement
}

/**
 * Icon은 asChild 전용이다: 렌더할 자기 태그가 없고 항상 children의 svg를 그대로
 * 내보낸다. 크기는 width/height "prop"이 아니라 CSS로 강제한다 — Slot의 mergeProps는
 * className/style/on*이 아닌 평범한 키에서 자식이 이미 가진 값을 이기게 하므로,
 * width/height를 prop으로 넘기면 소비자의 svg가 이미 width="24" 같은 속성을 갖고
 * 있을 때 그 값이 우리 값을 덮어써 버린다. CSS 클래스로 주면 이 문제가 없다 —
 * 프리젠테이션 속성(svg의 width= 등)은 실제 스타일시트 규칙에 항상 진다.
 */
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  {
    size = 'md',
    className,
    children,
    'aria-hidden': ariaHiddenProp,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...rest
  },
  ref,
) {
  // 라벨이 있으면(단독으로 의미를 전달하는 아이콘) 접근성 트리에 노출하고, 없으면
  // (텍스트 라벨 옆에 붙는 장식) 기본적으로 숨긴다. 소비자가 aria-hidden을 직접
  // 넘기면 그 값이 이 기본값보다 우선한다(아래 Slot이 이미 있는 값을 이기게 둔다).
  const hasAccessibleLabel = Boolean(ariaLabel ?? ariaLabelledBy)
  const ariaHidden = ariaHiddenProp ?? (hasAccessibleLabel ? undefined : true)

  // Button/Link와 동일한 이유의 ElementType 캐스트 — 분기가 없어도 Slot에 직접
  // JSX props를 스프레드하면 svg 전용 속성과 타입이 어긋나는 경우가 있어 그대로 쓴다.
  const Component: ElementType = Slot

  return (
    <Component
      ref={ref}
      className={cx(styles.icon, className)}
      data-size={size}
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      role={hasAccessibleLabel ? 'img' : undefined}
      {...rest}
    >
      {children}
    </Component>
  )
})
