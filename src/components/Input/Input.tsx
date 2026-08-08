import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../utils/cx'
import type { Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Input.module.css'

/** Input 전용 variant. 공통 Variant(solid/outline/ghost/link)와 축이 달라 별도로 둔다. */
export type InputVariant = 'outline' | 'filled'

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'disabled' | 'readOnly'> {
  /** 시각적 강조 단계. 기본 'outline' */
  variant?: InputVariant
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 유효성 검증 실패 표시. 스킴이 없으므로 danger 시맨틱 별칭을 직접 읽는다 */
  isInvalid?: boolean
  /** 네이티브 disabled를 그대로 쓰지 않는 이유: Input은 colorScheme이 없어 다른 상태
   *  prop(isInvalid)과 이름 축을 맞춰 isDisabled로 통일한다 */
  isDisabled?: boolean
  /** 네이티브 readOnly와 동일하게 동작하되 isInvalid/isDisabled와 이름 축을 맞춘다 */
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
    isDisabled = false,
    isReadOnly = false,
    startSlot,
    endSlot,
    fullWidth = false,
    className,
    style,
    ...rest
  },
  ref,
) {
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
      data-disabled={isDisabled || undefined}
      data-readonly={isReadOnly || undefined}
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
        disabled={isDisabled}
        readOnly={isReadOnly}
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
