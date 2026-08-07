import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Spinner.module.css'

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 스크린리더가 읽을 접근 가능한 이름. 기본 'Loading' */
  label?: string
}

/**
 * Button 내부의 비공개 `.spinner`(Button.module.css)와 코드를 공유하지 않는다 —
 * Tier 1은 컴포넌트끼리 import하지 않는다는 규약 때문이다. 대신 같은 토큰
 * (`--uikit-spinner-border`, `--uikit-duration-spin`)을 읽어 시각적으로만
 * 일치시킨다(스펙 §4-4).
 *
 * 페이지 배경 위에 곧장 놓이는 상태 표시자라 `--uikit-scheme-solid-bg`(면 색)가
 * 아니라 `--uikit-scheme-ghost-fg`(텍스트급 대비)를 읽는다 — plan.md의 스킴 슬롯
 * 매핑에 못박힌 대로다.
 */
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 'md', colorScheme = 'primary', label = 'Loading', className, ...rest },
  ref,
) {
  return (
    <span
      ref={ref}
      // role="status"는 accname 계산에서 "name from content"를 지원하는 역할
      // 목록(button/link/heading 등)에 없다 — 화면에 없는 텍스트 자식을 넣어도
      // 스크린리더가 그걸 이름으로 읽어주지 않는다(실측: 시각적으로 숨긴 텍스트
      // 자식으로 시도했다가 테스트가 실패해 드러났다). 그래서 aria-label이
      // 유일하게 동작하는 경로이고, 동시에 텍스트 자식을 만들지 않으므로 Avatar가
      // 겪었던 이중 발화(같은 이름이 두 경로로 노출)가 구조적으로 생기지 않는다.
      // role="status"는 암묵적으로 aria-live="polite" + aria-atomic="true"를 낸다.
      role="status"
      aria-label={label}
      className={cx(styles.spinner, className)}
      data-size={size}
      data-scheme={colorScheme}
      {...rest}
    />
  )
})
