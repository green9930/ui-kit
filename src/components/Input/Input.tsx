'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../utils/cx'
import type { Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Input.module.css'

/** Input 전용 variant. 공통 Variant(solid/outline/ghost/link)와 축이 달라 별도로 둔다. */
export type InputVariant = 'outline' | 'filled'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** 시각적 강조 단계. 기본 'outline' */
  variant?: InputVariant
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /**
   * 유효성 검증 실패 표시. 스킴이 없으므로 danger 시맨틱 별칭을 직접 읽는다.
   *
   * `aria-invalid`가 표준 DOM prop으로 별도로 넘어온 경우(FormField, react-hook-form
   * 같은 폼 라이브러리가 얹는다) 이 값과 함께 최종 invalid 판정에 쓰인다 — 이
   * 컴포넌트가 그 값을 누가 얹었는지 몰라도 `data-invalid`가 `isInvalid`와
   * `aria-invalid` 양쪽을 같이 본다(리뷰 라운드 1 I2). 다만 `isInvalid`와 소비자가
   * 명시한 `aria-invalid`가 서로 모순되는 값(예: `isInvalid` + `aria-invalid="false"`)을
   * 동시에 주면 `data-invalid`는 `isInvalid`를 따르고 렌더되는 `aria-invalid`는
   * 소비자가 명시한 값을 그대로 보존하므로 — 이 조합에서만 — 시각 상태와 렌더된
   * `aria-invalid`가 서로 다를 수 있다(자기모순적인 입력이라 회귀는 아니다).
   * `aria-invalid="grammar"`/`"spelling"`처럼 boolean이 아닌 값은 유효한 상태지만
   * 실제 "잘못됨"은 아니므로 danger 표시를 켜지 않는다 — Input.tsx의
   * `resolvedInvalid` 계산 참고.
   */
  isInvalid?: boolean
  /**
   * 네이티브 `disabled`의 별칭. isInvalid와 이름 축을 맞추려고 둘 다 받는다 —
   * 네이티브를 Omit하지 않는 이유는 스펙 §4-2에 있다: 같은 폼에 놓이는
   * Checkbox/Radio/Switch/Button은 네이티브 `disabled`를 쓰고,
   * `<Input {...fieldProps} />`처럼 react-hook-form·Formik의 필드 props를 펼치면
   * `disabled`가 그대로 넘어온다.
   *
   * 우선순위: `isDisabled ?? disabled`. 둘 다 넘어오면 명시적으로 이 라이브러리의
   * 이름을 고른 쪽(isDisabled)이 이긴다. `isDisabled={false} disabled`는 활성이다.
   */
  isDisabled?: boolean
  /** 네이티브 `readOnly`의 별칭. 우선순위는 `isReadOnly ?? readOnly`로 isDisabled와 같다 */
  isReadOnly?: boolean
  /** 입력 앞에 놓는 아이콘/텍스트 */
  startSlot?: ReactNode
  /** 입력 뒤에 놓는 아이콘/버튼 */
  endSlot?: ReactNode
  /** 부모 폭을 가득 채운다 */
  fullWidth?: boolean
}

/**
 * ref는 바깥 wrapper가 아니라 네이티브 input에 꽂힌다 — 소비자가 `.focus()`,
 * `.select()` 등을 호출하는 대상은 실제 입력 요소여야 하기 때문이다. 반대로
 * className은 관례대로 바깥 wrapper(테두리·배경을 그리는 시각적 루트)에 붙는다.
 * 두 target이 갈리는 것이 이 컴포넌트의 유일하게 비직관적인 지점이라 여기 적어둔다.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    variant = 'outline',
    size = 'md',
    isInvalid = false,
    isDisabled,
    isReadOnly,
    disabled,
    readOnly,
    startSlot,
    endSlot,
    fullWidth = false,
    className,
    style,
    'aria-invalid': ariaInvalidProp,
    ...rest
  },
  ref,
) {
  // 별칭이 네이티브를 이긴다 — 자세한 근거는 InputProps의 isDisabled JSDoc 참고.
  const resolvedDisabled = isDisabled ?? disabled ?? false
  const resolvedReadOnly = isReadOnly ?? readOnly ?? false

  // aria-invalid를 `rest`에 남겨 `{...rest}`가 나중에 덮어쓰게 하지 않는다(리뷰
  // 라운드 1 I2/C1) — 그러면 승부가 소스 순서에 걸려, "값이 없을 때 키를 안 만든다"를
  // FormField 쪽에서 지켜도 다음 소비자가 같은 실수를 반복할 수 있다. 여기서 직접
  // 꺼내 한 번만 계산·적용하면 그 경합 자체가 사라진다. 'grammar'/'spelling'은
  // 유효한 aria-invalid 값이지만 실제 "잘못됨"을 뜻하지 않으므로 truthy가 아니라
  // 정확히 true(boolean)/'true'(string)인지 비교한다.
  const resolvedInvalid = isInvalid || ariaInvalidProp === true || ariaInvalidProp === 'true'
  // 소비자가 boolean이 아닌 값(grammar/spelling 등)을 명시했다면 그 값을 그대로
  // 보존한다 — "시각적으로 invalid로 취급할지"와 "실제 렌더되는 attribute 값"은
  // 다른 몫이다.
  const resolvedAriaInvalid = ariaInvalidProp !== undefined ? ariaInvalidProp : resolvedInvalid || undefined

  return (
    <span
      className={cx(styles.group, className)}
      // style은 className과 같은 엘리먼트(시각적 루트인 wrapper)에 붙어야 한다.
      // rest로 흘려보내면 안쪽 input에 적용되는데, fullWidth가 켜진 .group은 여전히
      // width:100%라 <Input fullWidth style={{ maxWidth: 400 }} />가 아무 효과도 없다.
      style={style}
      data-size={size}
      data-variant={variant}
      data-invalid={resolvedInvalid || undefined}
      data-disabled={resolvedDisabled || undefined}
      data-read-only={resolvedReadOnly || undefined}
      data-full-width={fullWidth || undefined}
    >
      {startSlot ? (
        <span className={styles.slot} data-slot="start">
          {startSlot}
        </span>
      ) : null}
      <input
        ref={ref}
        className={styles.input}
        disabled={resolvedDisabled}
        readOnly={resolvedReadOnly}
        aria-invalid={resolvedAriaInvalid}
        {...rest}
      />
      {endSlot ? (
        <span className={styles.slot} data-slot="end">
          {endSlot}
        </span>
      ) : null}
    </span>
  )
})
