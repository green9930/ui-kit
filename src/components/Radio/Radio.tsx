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
import styles from './Radio.module.css'

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /**
   * 유효성 검증 실패 표시. Checkbox와 동일하게 스킴과 무관한 danger 시맨틱 별칭을 읽는다.
   *
   * `aria-invalid`가 표준 DOM prop으로 별도로 넘어온 경우 이 값과 함께 최종 invalid
   * 판정에 쓰인다 — Input과 동일한 이유(리뷰 라운드 1 I2). `aria-invalid="grammar"`/
   * `"spelling"`은 danger 표시를 켜지 않는다.
   */
  isInvalid?: boolean
  /** 라디오 옆에 붙는 라벨 텍스트 */
  children?: ReactNode
}

/**
 * Checkbox와 달리 labelPlacement가 없다(spec §4-2에 없는 축) — 라벨은 항상 입력
 * 뒤에 고정한다. `indeterminate`도 없다. 세 상태(checked/unchecked/indeterminate)가
 * 아니라 두 상태만 갖는 라디오 특성상 두 prop 모두 스펙에서 원래 빠져 있다.
 */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  {
    size = 'md',
    colorScheme = 'primary',
    isInvalid = false,
    className,
    style,
    children,
    checked,
    defaultChecked,
    disabled,
    onChange,
    'aria-invalid': ariaInvalidProp,
    ...rest
  },
  ref,
) {
  // Input.tsx와 동일한 이유·동일한 계산(리뷰 라운드 1 I2/C1 참고).
  const resolvedInvalid = isInvalid || ariaInvalidProp === true || ariaInvalidProp === 'true'
  const resolvedAriaInvalid = ariaInvalidProp !== undefined ? ariaInvalidProp : resolvedInvalid || undefined

  // checked가 넘어오면 제어, 넘어오지 않으면 defaultChecked로 시드한 내부 상태.
  // Checkbox와 동일한 규칙.
  const isControlled = checked !== undefined
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false)
  const isChecked = isControlled ? Boolean(checked) : internalChecked

  // checked를 항상 넘기면(값이 있든 없든) input이 언제나 React 제어 상태가 되는데,
  // 같은 name을 공유하는 라디오 여러 개가 전부 이렇게 강제 제어되면 네이티브
  // radio-group 배타 선택(브라우저가 자동으로 형제를 uncheck)이 React의 controlled
  // input 복원 로직과 충돌해 클릭이 먹히지 않는다(실측 확인). 비제어 모드에서는
  // checked를 아예 넘기지 않고 defaultChecked만 넘겨 DOM이 그룹을 스스로 관리하게
  // 둔다 — data-checked 표시는 이 내부 상태(internalChecked)로만 그린다.
  const controlledProps = isControlled
    ? { checked: isChecked }
    : { defaultChecked }

  return (
    // 스킴 색 변수는 자손에게만 내려가므로 .input(숨김)과 .face(시각)의 공통 조상인
    // label에 둔다 — Checkbox와 동일한 이유.
    <label
      className={cx(styles.root, className)}
      // Checkbox와 같은 이유로 style을 className과 같은 엘리먼트에 붙인다 — rest로
      // 흘려보내면 clip된 1x1 native input에 적용돼 소리 없이 무시된다.
      style={style}
      data-size={size}
      data-scheme={colorScheme}
      data-checked={isChecked || undefined}
      data-invalid={resolvedInvalid || undefined}
      data-disabled={disabled || undefined}
    >
      <input
        ref={ref}
        type="radio"
        className={styles.input}
        disabled={disabled}
        aria-invalid={resolvedAriaInvalid}
        onChange={(event) => {
          if (!isControlled) setInternalChecked(event.target.checked)
          onChange?.(event)
        }}
        {...controlledProps}
        {...rest}
      />
      <span className={styles.face} aria-hidden="true">
        <span className={styles.dot} />
      </span>
      {children != null ? <span className={styles.label}>{children}</span> : null}
    </label>
  )
})
