'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './Skeleton.module.css'

export type SkeletonVariant = 'text' | 'circle' | 'rect'

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  /** 모양. 기본 'text' */
  variant?: SkeletonVariant
  /** 가로 크기. 숫자면 px, 문자열이면 그대로(예: '100%') */
  width?: number | string
  /** 세로 크기. 숫자면 px, 문자열이면 그대로 */
  height?: number | string
  /** 몇 줄을 그릴지. variant='text'일 때만 의미가 있다 */
  lines?: number
}

/**
 * lines는 variant='text'일 때만 쓰인다(스펙 §4-4 표). circle/rect와 함께 넘어오면
 * 타입 에러로 막는 대신 조용히 무시한다 — 폼 컨트롤 하나를 텍스트/원형 사이에서
 * 토글하는 상위 컴포넌트가 lines를 걷어내는 걸 잊는 흔한 실수 시나리오에서, 예외를
 * 던지거나 경고를 스팸하는 것보다 "lines가 없었던 것처럼" 렌더하는 쪽이 덜 위험하다.
 *
 * 접근성: Skeleton은 로딩 중임을 스스로 알릴 수단이 없다(스펙에 label류 prop이
 * 없다) — 그래서 이 컴포넌트가 낼 수 있는 유일하게 정직한 선택은 통째로
 * aria-hidden이다. "모양만 있고 의미는 없는 여러 개의 도형"을 스크린리더에
 * 그대로 노출하면 아무 정보도 없는 상태를 여러 번 읽어주는 잡음이 된다. 로딩
 * 사실 자체를 알려야 한다면 그 책임은 Skeleton 바깥의 Spinner(role=status)나
 * 소비자가 직접 놓는 aria-live 텍스트에 있다 — Skeleton은 그 역할을 위임받은
 * prop이 없으므로 스스로 떠맡지 않는다.
 */
export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton(
  { variant = 'text', width, height, lines, className, style, ...rest },
  ref,
) {
  // 소비자의 style은 실제로 DOM에 반영되는 루트 엘리먼트 딱 하나에만 얹는다 —
  // 단일 줄 경로에서는 그 span 자신, 여러 줄 경로에서는 바깥 래퍼다. width/height는
  // "이 치수의 도형을 그려라"라는 컴포넌트 prop이라 성격이 다르다 — 줄마다 반복해서
  // 적용되는 게 맞고(각 줄이 같은 높이를 가져야 텍스트처럼 보인다), dimensionStyle로
  // 분리해 style과 별도로 다룬다. 이전에는 `{ ...style, width, height }`를 하나로
  // 합쳐 매 줄에 그대로 복사했는데, 그러면 예를 들어 `style={{ margin: 8 }}`가
  // 래퍼와 모든 줄에 각각 적용돼 마진이 중첩되는 버그가 있었다(리뷰 라운드 1 M15).
  const dimensionStyle: CSSProperties = { width, height }

  // variant가 text가 아니면 lines를 무시한다 — 위 주석 참고.
  const lineCount = variant === 'text' ? Math.max(1, lines ?? 1) : 1

  if (lineCount <= 1) {
    return (
      <span
        ref={ref}
        aria-hidden="true"
        className={cx(styles.skeleton, className)}
        data-variant={variant}
        style={{ ...style, ...dimensionStyle }}
        {...rest}
      />
    )
  }

  // 여러 줄일 때는 바깥 래퍼에 ref/className/style을 싣고, 줄마다 별도의 skeleton
  // span을 그린다(줄 자체에는 소비자 style을 다시 넣지 않는다 — 위 주석 참고).
  // 마지막 줄만 짧게 그려 "문단이 끝나는 자리"처럼 보이게 한다 — 모든 줄이 같은
  // 너비면 표 같은 인상을 줘 실제 텍스트 문단과 어긋난다.
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cx(styles.lines, className)}
      style={style}
      {...rest}
    >
      {Array.from({ length: lineCount }, (_, index) => {
        const isLast = index === lineCount - 1
        const lineStyle =
          isLast && width === undefined ? { ...dimensionStyle, width: '75%' } : dimensionStyle
        return (
          <span key={index} className={styles.skeleton} data-variant={variant} style={lineStyle} />
        )
      })}
    </span>
  )
})
