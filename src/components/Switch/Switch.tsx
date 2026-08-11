'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Switch.module.css'

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 라벨(children)을 입력 앞/뒤 어디에 둘지. 기본 'end' */
  labelPlacement?: 'start' | 'end'
  /** 스위치 옆에 붙는 라벨 텍스트 */
  children?: ReactNode
}

/**
 * spec §4-2에는 isInvalid도 indeterminate도 없다 — 토글은 "제출 전 검증"의 대상이
 * 되는 경우가 드물고, 세 상태를 가질 이유가 없기 때문이다. Checkbox/Radio의 상위
 * 집합이 아니라 독립적으로 좁힌 축이다.
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    size = 'md',
    colorScheme = 'primary',
    labelPlacement = 'end',
    className,
    style,
    children,
    checked,
    defaultChecked,
    disabled,
    onChange,
    ...rest
  },
  ref,
) {
  // Radio에서 실측한 문제와 같은 이유로, 비제어 모드에서는 checked를 아예 넘기지
  // 않는다(defaultChecked만). Switch는 name을 공유하는 그룹 개념이 없어 실제로
  // 충돌이 나지는 않지만, 세 컴포넌트가 같은 제어/비제어 패턴을 쓰는 편이 다음
  // 배치 구현자가 셋 중 하나만 보고도 나머지를 예측할 수 있게 한다.
  const isControlled = checked !== undefined
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false)
  const isChecked = isControlled ? Boolean(checked) : internalChecked
  const controlledProps = isControlled ? { checked: isChecked } : { defaultChecked }

  return (
    <label
      className={cx(styles.root, className)}
      // Checkbox/Radio와 같은 이유로 style을 className과 같은 엘리먼트에 붙인다 —
      // rest로 흘려보내면 clip된 1x1 native input에 적용돼 소리 없이 무시된다.
      style={style}
      data-size={size}
      data-scheme={colorScheme}
      data-checked={isChecked || undefined}
      data-disabled={disabled || undefined}
      data-label-placement={labelPlacement}
    >
      <input
        ref={ref}
        type="checkbox"
        role="switch"
        className={styles.input}
        disabled={disabled}
        onChange={(event) => {
          if (!isControlled) setInternalChecked(event.target.checked)
          onChange?.(event)
        }}
        {...controlledProps}
        {...rest}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      {children != null ? <span className={styles.label}>{children}</span> : null}
    </label>
  )
})
