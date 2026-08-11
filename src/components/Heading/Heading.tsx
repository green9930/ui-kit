'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { FontWeight } from '../../types'
import '../../styles/tokens.css'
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

/**
 * level은 타입 레벨에서만 1~6으로 막혀 있다 — TS를 거치지 않는 JS 소비자나
 * 런타임에 계산된 값이 범위를 벗어나면(예: level={7}) 두 가지가 동시에 깨진다:
 * `h7`은 유효한 HTML 태그가 아니라 브라우저가 알 수 없는 커스텀 엘리먼트로 취급해
 * heading 시맨틱 자체를 잃고, `SIZE_FROM_LEVEL[7]`도 undefined라 어떤 font-size
 * 규칙도 걸리지 않는다(Fix 1 M5). 1~6으로 클램프해 두 문제를 한 번에 막는다 —
 * 조용히 잘못된 값을 받아도 최소한 유효한 heading으로는 남는다.
 *
 * `Number.isFinite` 가드가 먼저 와야 한다(Fix 1 라운드 2 신규 Minor) — level이
 * `NaN`이면(예: 소비자가 잘못 계산한 값을 그대로 넘길 때) `Math.max(1, Math.round(NaN))`도
 * `NaN`을 반환해(NaN이 섞인 Math.max/min은 항상 NaN) 클램프가 클램프를 안 하는
 * 셈이 된다 — 정확히 이 클램프가 막으려던 것과 같은 실패(`<hNaN>`)가 다른
 * 입력 경로로 재발한다. 유효하지 않으면 가장 보수적인 선택인 1(최상위 제목)로
 * 떨어뜨린다.
 */
function clampLevel(level: number): HeadingLevel {
  if (!Number.isFinite(level)) return 1
  return Math.min(6, Math.max(1, Math.round(level))) as HeadingLevel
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
}

/**
 * asChild를 명시적으로 갖지 않는다(스펙 §4-2 2026-08-07 판정) — asChild를 주면
 * 렌더되는 태그가 소비자 것이 되는데 `role="heading"`도 `aria-level`도 따라오지
 * 않아, `<Heading level={2} asChild><div>`가 heading 의미를 통째로 잃는다.
 * level과 size를 분리한 이유("붙여두면 접근성을 깨뜨린다")를 asChild가 그대로
 * 되풀이하는 셈이라 아예 열지 않는다. 태그만 바꾸고 싶으면 className/style로 시각을
 * 바꾸거나, 정말 다른 시맨틱이 필요하면 level 자체를 바꾼다.
 */
export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
  { level, size, weight, truncate, className, style, children, ...rest },
  ref,
) {
  const safeLevel = clampLevel(level)
  const resolvedSize = size ?? SIZE_FROM_LEVEL[safeLevel]

  // 렌더 대상 태그가 h1~h6 여섯 갈래로 갈려 Button/Link와 동일한 이유로 ElementType
  // 캐스트를 쓴다 — const 바인딩은 초기화식의 리터럴 타입을 그대로 좁혀 들고 있어
  // `as ElementType`로 명시적으로 지워야 한다(Code.tsx에서 같은 이유로 tsc 에러로
  // 확인된 패턴).
  const Component: ElementType = `h${safeLevel}` as ElementType

  const truncateStyle: CSSProperties | undefined =
    truncate !== undefined
      ? ({ ...style, '--uikit-line-clamp': truncate } as CSSProperties)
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
