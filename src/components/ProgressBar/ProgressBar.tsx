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
import styles from './ProgressBar.module.css'

export interface ProgressBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'aria-label'> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 진행률. 없으면 indeterminate — 얼마나 걸릴지 모르는 작업을 나타낸다 */
  value?: number
  /** value의 상한. 기본 100 */
  max?: number
  /**
   * 접근 가능한 이름. 화면에는 그리지 않는다 — 시각적 캡션이 필요하면 소비자가
   * Text 등으로 옆에 직접 둔다(Tier 1은 조합하지 않는다).
   *
   * `label`이 아니라 `aria-label`인 이유(스펙 §4-4): `label`은 이 저장소 안에서
   * Divider의 "화면에 보이는 ReactNode"라는 뜻으로도 쓰여, 이름만 보고 화면에
   * 그려지는지 아닌지 알 방법이 없었다. IconButton이 같은 문제를 `aria-label`
   * 재선언으로 풀었으므로 그 답을 그대로 따른다.
   *
   * 필수다(리뷰 라운드 1, Important 1) — `role="progressbar"`는 ARIA의 Accessible
   * Name Required 역할이라, 이름이 없으면 axe `aria-progressbar-name`(WCAG 4.1.2)을
   * 위반한다. 옵셔널로 두면 `<ProgressBar value={50} />`처럼 가장 흔한 사용법이
   * 바로 그 위반을 만들어낸다 — IconButton의 필수 `aria-label`(IconButton.tsx)과
   * 같은 이유로, 런타임 경고 대신 컴파일 타임에 막는다.
   */
  'aria-label': string
  /** 진행률을 숫자로도 화면에 보여준다. indeterminate일 때는 보여줄 숫자가
   *  없어 아무것도 렌더하지 않는다 */
  showValue?: boolean
}

/**
 * ARIA 설계(§4-4):
 * - determinate(value 있음): aria-valuenow에 0~max로 클램프한 값을 싣는다.
 * - indeterminate(value 없음): aria-valuenow를 아예 렌더하지 않는다. 0을 넣으면
 *   "0% 완료"라는 거짓 진행률을 발화하게 되므로, React가 undefined prop을 속성
 *   자체를 생략하는 동작을 그대로 이용한다. aria-valuemin/aria-valuemax는 모드와
 *   무관하게 항상 유지한다 — 이 둘은 위젯의 "눈금(척도)"을 기술할 뿐 "현재 읽음값"이
 *   아니라서, 읽음값을 모른다고 척도까지 지울 이유가 없다(반대 선택 — indeterminate일
 *   때 셋 다 지우는 것도 고려했으나, 그러면 모드가 바뀔 때마다 세 속성이 한꺼번에
 *   나타났다 사라졌다 해서 소비자 코드에서 불필요하게 갈래가 늘어난다). aria-busy를
 *   더해 "값을 모르는 게 아니라 계속 진행 중"이라는 신호를 보강한다(Button의
 *   isLoading과 같은 근거).
 *
 * showValue가 켜져도 시각적 숫자 텍스트는 aria-hidden이다 — aria-valuenow가 이미
 * 같은 값을 스크린리더에 전달하므로, 텍스트 노드를 또 노출하면 Avatar가 겪었던
 * 이중 발화가 재현된다.
 */
export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(function ProgressBar(
  {
    size = 'md',
    colorScheme = 'primary',
    value,
    max = 100,
    'aria-label': ariaLabel,
    showValue = false,
    className,
    ...rest
  },
  ref,
) {
  const isIndeterminate = value === undefined
  // max<=0(0 또는 음수)을 그대로 나누면 NaN%/음수 폭이 나온다(리뷰 라운드 1, M10) —
  // 잘못된 max를 곱셈에서만 살짝 보정하는 대신 기본값(100)으로 완전히 되돌린다.
  // 그래야 aria-valuemax도 채움 폭 계산과 항상 같은 값을 말해, AT에 알리는 척도와
  // 화면에 그리는 척도가 어긋나지 않는다.
  const safeMax = max > 0 ? max : 100
  const clampedValue = isIndeterminate ? undefined : Math.min(Math.max(value, 0), safeMax)
  const percent = clampedValue === undefined ? undefined : (clampedValue / safeMax) * 100

  return (
    <div
      ref={ref}
      role="progressbar"
      className={cx(styles.progressBar, className)}
      data-size={size}
      data-scheme={colorScheme}
      data-indeterminate={isIndeterminate || undefined}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clampedValue}
      aria-busy={isIndeterminate || undefined}
      aria-label={ariaLabel}
      {...rest}
    >
      <div className={styles.track}>
        <div
          className={styles.fill}
          style={percent === undefined ? undefined : { width: `${percent}%` }}
        />
      </div>
      {showValue && percent !== undefined ? (
        <span className={styles.value} aria-hidden="true">
          {Math.round(percent)}%
        </span>
      ) : null}
    </div>
  )
})
