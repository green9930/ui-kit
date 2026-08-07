import {
  forwardRef,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
} from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import type { FontWeight, TextSize, Tone } from '../../types'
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
  /** 자식 엘리먼트를 대신 렌더링한다(예: span/div로 태그 교체) */
  asChild?: boolean
}

export const Text = forwardRef<HTMLParagraphElement, TextProps>(function Text(
  {
    size = 'md',
    weight,
    tone = 'default',
    align,
    truncate,
    mono = false,
    asChild = false,
    className,
    style,
    children,
    ...rest
  },
  ref,
) {
  // Button/Link와 동일한 이유로 ElementType 캐스트를 쓴다 — TextProps는 정확한
  // 공개 API로 남기고, 렌더 대상 선택만 로컬 구현 세부사항으로 좁힌다.
  const Component: ElementType = asChild ? Slot : 'p'

  // truncate는 인스턴스마다 다른 숫자라 클래스가 아니라 CSS 변수로 값을 실어 보낸다.
  // 소비자가 직접 넘긴 style과 병합하되, --uikit-text-line-clamp는 우리가 정한다.
  const truncateStyle: CSSProperties | undefined =
    truncate !== undefined
      ? ({ ...style, '--uikit-text-line-clamp': truncate } as CSSProperties)
      : style

  return (
    <Component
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
    </Component>
  )
})
