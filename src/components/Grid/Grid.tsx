// 'use client' 없음 — Stack과 같은 이유(스펙 §2). forwardRef 외 훅이 없다.

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './Grid.module.css'

export type GridColumns = number | 'auto-fill'
export type GridAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline'
export type GridJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'

export interface GridProps extends HTMLAttributes<HTMLDivElement> {
  /** 열 개수(고정 정수) 또는 'auto-fill'. `minItemWidth`와 함께 쓰일 때의 우선순위는
   *  아래 컴포넌트 주석 참고 */
  columns?: GridColumns
  /** 행·열 공통 간격. 토큰 키만 받는다 */
  gap?: SpaceToken
  /** 열 간격. 지정하면 `gap`의 열 성분을 덮는다 */
  columnGap?: SpaceToken
  /** 행 간격. 지정하면 `gap`의 행 성분을 덮는다 */
  rowGap?: SpaceToken
  /**
   * `columns='auto-fill'`(또는 columns 생략)일 때 각 아이템이 가질 최소 폭.
   * 카드 그리드마다 "카드 하나의 적정 최소 폭"이 다 달라 디자인 토큰 사다리로
   * 미리 못 박을 수 없는 값이다 — AspectRatio의 `ratio`와 같은 성격(스펙에
   * 없는, 인스턴스마다 다른 런타임 CSS 길이)이라 토큰 키가 아니라 자유
   * CSS 길이 문자열(`'12rem'`, `'200px'`)을 받는다. `gap`이 자유 값을 막는
   * 이유(스펙 §1 — 간격은 디자인 시스템의 유한한 축)와 다른 축이다.
   */
  minItemWidth?: string
  /** 그리드 아이템의 교차축(셀 내부) 정렬. align-items로 매핑된다 */
  align?: GridAlign
  /** 그리드 트랙 전체의 배치. justify-content로 매핑된다(between/around/evenly는
   *  -items 프로퍼티가 지원하지 않아 -content 쪽으로 뺐다 — 아래 컴포넌트 주석 참고) */
  justify?: GridJustify
  /** 자식 엘리먼트를 대신 렌더링한다 */
  asChild?: boolean
}

/**
 * `columns`와 `minItemWidth`의 우선순위(하드파트, 스펙에 명시 안 됨 — 여기서 결정):
 *
 * 1. `columns`가 숫자면 그 숫자가 무조건 이긴다 — `repeat(N, minmax(0, 1fr))`로 고정
 *    열 개수를 만든다. `minItemWidth`는 이 모드에서 의미가 없어(고정 개수 vs 최소
 *    폭은 같은 track list 안에서 동시에 만족시킬 수 없는 서로 다른 전략이다)
 *    조용히 무시된다.
 * 2. `columns`가 숫자가 아니고 `minItemWidth`가 있으면 auto-fill로 간다 —
 *    `repeat(auto-fill, minmax(minItemWidth, 1fr))`. `columns='auto-fill'`을 굳이
 *    같이 안 줘도 된다: `minItemWidth`를 준다는 것 자체가 "반응형으로 채워 넣어라"는
 *    의도이므로, `columns` 생략 + `minItemWidth`만 준 경우도 이 경로를 탄다(인체공학
 *    적 기본값 — 매번 `columns="auto-fill"`을 같이 적으라고 강제할 이유가 없다).
 * 3. `columns='auto-fill'`인데 `minItemWidth`가 없으면 `grid-template-columns`를
 *    아예 선언하지 않는다 — auto-fill은 minmax 하한 없이는 의미가 없어(무한정 좁은
 *    트랙을 채우려 들어 사실상 1열이 되거나 레이아웃이 깨진다), 억지 기본 폭을 CSS에
 *    리터럴로 박아 넣는 대신(전역 제약: 리터럴 치수 금지) 아무것도 안 하고 CSS
 *    기본값(`none`, 암묵적 1열 쌓임)으로 떨어지게 한다. Grid.stories.tsx와 README에
 *    "auto-fill은 minItemWidth와 함께 쓴다"를 명시한다.
 * 4. 아무것도 없으면(4번 다 해당 없음) `grid-template-columns`를 선언하지 않는다 —
 *    gap 미지정이 CSS 폴백(0)으로 떨어지는 것과 같은 논리로, 소비자가 className으로
 *    직접 track list를 정의할 여지를 남긴다.
 */
export const Grid = forwardRef<HTMLDivElement, GridProps>(function Grid(
  {
    columns,
    gap,
    columnGap,
    rowGap,
    minItemWidth,
    align,
    justify,
    asChild = false,
    className,
    style,
    children,
    ...rest
  },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  let templateColumns: string | undefined
  if (typeof columns === 'number') {
    templateColumns = `repeat(${columns}, minmax(0, 1fr))`
  } else if (minItemWidth) {
    templateColumns = `repeat(auto-fill, minmax(${minItemWidth}, 1fr))`
  }

  // gap 계열도 Stack과 같은 0/undefined 구분 규칙을 따른다 — `=== undefined`로만 분기한다.
  const resolvedStyle = {
    ...style,
    ...(templateColumns === undefined ? {} : { '--uikit-grid-template-columns': templateColumns }),
    ...(gap === undefined ? {} : { '--uikit-grid-gap': spaceVar(gap) }),
    ...(columnGap === undefined ? {} : { '--uikit-grid-column-gap': spaceVar(columnGap) }),
    ...(rowGap === undefined ? {} : { '--uikit-grid-row-gap': spaceVar(rowGap) }),
  } as CSSProperties

  return (
    <Component
      ref={ref}
      className={cx(styles.grid, className)}
      style={resolvedStyle}
      data-align={align}
      data-justify={justify}
      {...rest}
    >
      {children}
    </Component>
  )
})
