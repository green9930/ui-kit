import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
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
  const resolvedStyle: CSSProperties = {
    ...style,
    width,
    height,
  }

  // variant가 text가 아니면 lines를 무시한다 — 위 주석 참고.
  const lineCount = variant === 'text' ? Math.max(1, lines ?? 1) : 1

  if (lineCount <= 1) {
    return (
      <span
        ref={ref}
        aria-hidden="true"
        className={cx(styles.skeleton, className)}
        data-variant={variant}
        style={resolvedStyle}
        {...rest}
      />
    )
  }

  // 여러 줄일 때는 바깥 래퍼에 ref/className/style을 싣고, 줄마다 별도의 skeleton
  // span을 그린다. 마지막 줄만 짧게 그려 "문단이 끝나는 자리"처럼 보이게 한다 —
  // 모든 줄이 같은 너비면 표 같은 인상을 줘 실제 텍스트 문단과 어긋난다.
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
        return (
          <span
            key={index}
            className={styles.skeleton}
            data-variant={variant}
            style={isLast && width === undefined ? { ...resolvedStyle, width: '75%' } : resolvedStyle}
          />
        )
      })}
    </span>
  )
})
