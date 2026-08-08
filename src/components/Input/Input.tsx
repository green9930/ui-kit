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
  /** 유효성 검증 실패 표시. 스킴이 없으므로 danger 시맨틱 별칭을 직접 읽는다 */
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
    ...rest
  },
  ref,
) {
  // 별칭이 네이티브를 이긴다 — 자세한 근거는 InputProps의 isDisabled JSDoc 참고.
  const resolvedDisabled = isDisabled ?? disabled ?? false
  const resolvedReadOnly = isReadOnly ?? readOnly ?? false

  return (
    <span
      className={cx(styles.group, className)}
      // style은 className과 같은 엘리먼트(시각적 루트인 wrapper)에 붙어야 한다.
      // rest로 흘려보내면 안쪽 input에 적용되는데, fullWidth가 켜진 .group은 여전히
      // width:100%라 <Input fullWidth style={{ maxWidth: 400 }} />가 아무 효과도 없다.
      style={style}
      data-size={size}
      data-variant={variant}
      data-invalid={isInvalid || undefined}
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
        aria-invalid={isInvalid || undefined}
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
