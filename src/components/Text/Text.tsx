'use client'

// 이 파일은 모듈 최상위에서 forwardRef를 호출한다. React 패키지의 react-server
// 진입점(Server Component가 쓰는 조건부 export)에는 forwardRef가 없어서(실측 확인),
// Server Component가 이 파일을 import하면 그 지점에서 바로 터진다. 클라이언트 경계를
// 컴포넌트가 직접 선언해 소비자가 자기 파일에 'use client'를 붙여 우회할 필요를 없앤다.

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
