'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { FontWeight, TextSize, Tone } from '../../types'
import '../../styles/tokens.css'
import styles from './Text.module.css'

export type TextAlign = 'left' | 'center' | 'right'

export interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  /** 글자 크기 단계. 기본 'md' */
  size?: TextSize
  /** 글자 무게 */
  weight?: FontWeight
  /** 색 무게. 기본 'default' — 'muted'는 fg-muted를 읽는다(subtle 단계는 없음) */
  tone?: Tone
  /** 텍스트 정렬 */
  align?: TextAlign
  /**
   * 줄 수 제한. `-webkit-line-clamp` 하나로만 처리한다 — truncate={1}도 같은 경로를
   * 탄다(§6-4 결정). 단일 줄 말줄임을 위해 `text-overflow: ellipsis` 경로를 따로 두지
   * 않는 이유는, 두 경로를 유지하면 1과 2 사이에서 시각적으로 다른 잘림 방식(단어
   * 단위 vs 줄 단위)이 생겨 truncate 값을 올릴 때 동작이 갑자기 바뀌기 때문이다.
   */
  truncate?: number
  /** 모노스페이스 폰트로 전환한다(예: 숫자 표, 코드 조각이 아닌 일반 텍스트에서 자릿수 정렬용) */
  mono?: boolean
}

/**
 * asChild는 갖지 않는다(스펙 §4-2 2026-08-07 판정) — Text는 구조적으로는 asChild가
 * 가능하지만 지금 바꿀 이유가 마땅치 않고, npm 공개 배포라 한번 내보낸 API는 영원히
 * 지원해야 한다. 나중에 여는 건 비파괴적이지만 지금 여는 건 되돌릴 수 없는 결정이라
 * 미룬다.
 */
export const Text = forwardRef<HTMLParagraphElement, TextProps>(function Text(
  { size = 'md', weight, tone = 'default', align, truncate, mono = false, className, style, children, ...rest },
  ref,
) {
  // truncate는 인스턴스마다 다른 숫자라 클래스가 아니라 CSS 변수로 값을 실어 보낸다.
  // 소비자가 직접 넘긴 style과 병합하되, --uikit-line-clamp는 우리가 정한다.
  const truncateStyle: CSSProperties | undefined =
    truncate !== undefined
      ? ({ ...style, '--uikit-line-clamp': truncate } as CSSProperties)
      : style

  return (
    <p
      ref={ref}
      className={cx(styles.text, className)}
      style={truncateStyle}
      data-size={size}
      data-weight={weight}
      data-tone={tone}
      data-align={align}
      data-mono={mono || undefined}
      data-truncate={truncate !== undefined || undefined}
      {...rest}
    >
      {children}
    </p>
  )
})
