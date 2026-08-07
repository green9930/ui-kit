import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import styles from './ProgressBar.module.css'

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 진행률. 없으면 indeterminate — 얼마나 걸릴지 모르는 작업을 나타낸다 */
  value?: number
  /** value의 상한. 기본 100 */
  max?: number
  /** 접근 가능한 이름(aria-label). 화면에는 그리지 않는다 — 시각적 캡션이
   *  필요하면 소비자가 Text 등으로 옆에 직접 둔다(Tier 1은 조합하지 않는다) */
  label?: string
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
    label,
    showValue = false,
    className,
    ...rest
  },
  ref,
) {
  const isIndeterminate = value === undefined
  const clampedValue = isIndeterminate ? undefined : Math.min(Math.max(value, 0), max)
  const percent = clampedValue === undefined ? undefined : (clampedValue / max) * 100

  return (
    <div
      ref={ref}
      role="progressbar"
      className={cx(styles.progressBar, className)}
      data-size={size}
      data-scheme={colorScheme}
      data-indeterminate={isIndeterminate || undefined}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clampedValue}
      aria-busy={isIndeterminate || undefined}
      aria-label={label}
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
