'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Spinner.module.css'

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'aria-label'> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /**
   * 스크린리더가 읽을 접근 가능한 이름. 기본 'Loading'. 화면에는 그리지 않는다.
   *
   * `label`이 아니라 `aria-label`인 이유(스펙 §4-4): `label`은 이 저장소 안에서
   * Divider의 "화면에 보이는 ReactNode"라는 뜻으로도 쓰인다. 이름만 보고 어느 쪽인지
   * 알 방법이 없어 `<Spinner label="업로드 중" />`이 화면에 아무것도 안 그리는 걸
   * 소비자가 예측할 수 없었다. IconButton이 같은 문제를 `aria-label` 재선언으로
   * 풀었으므로 그 답을 그대로 따른다 — 여기서는 기본값이 있어 optional이다.
   */
  'aria-label'?: string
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
  { size = 'md', colorScheme = 'primary', 'aria-label': ariaLabel = 'Loading', className, ...rest },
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
      aria-label={ariaLabel}
      className={cx(styles.spinner, className)}
      data-size={size}
      data-scheme={colorScheme}
      {...rest}
    />
  )
})
