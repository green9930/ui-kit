'use client'

// 이 파일은 모듈 최상위에서 forwardRef를 호출한다. React 패키지의 react-server
// 진입점(Server Component가 쓰는 조건부 export)에는 forwardRef가 없어서(실측 확인),
// Server Component가 이 파일을 import하면 그 지점에서 바로 터진다. 클라이언트 경계를
// 컴포넌트가 직접 선언해 소비자가 자기 파일에 'use client'를 붙여 우회할 필요를 없앤다.

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
import styles from './IconButton.module.css'

/** Button과 같은 3단 variant를 쓰지만 'link'는 뺀다 — 아이콘 하나만 담는 정사각
 *  버튼에서 "인라인 텍스트처럼 흐르는" link variant는 의미가 없다. */
export type IconButtonVariant = 'solid' | 'outline' | 'ghost'

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** 시각적 강조 단계. 기본 'solid' */
  variant?: IconButtonVariant
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' — Button과 같은 스킴 슬롯을 그대로 상속해서 읽는다 */
  colorScheme?: ColorScheme
  /** 진행 중 표시. 아이콘을 스피너로 바꾸고 버튼을 비활성화한다 */
  isLoading?: boolean
  /** 완전한 원형으로 만든다(기본은 크기별 radius) */
  isRound?: boolean
  /**
   * 아이콘 전용 버튼은 시각적 텍스트가 없어 접근 가능한 이름을 가질 방법이
   * aria-label뿐이다. 런타임 경고에 의존하지 않고 빠뜨리면 컴파일이 막히도록
   * `ButtonHTMLAttributes`에서 옵셔널이던 `aria-label`을 Omit한 뒤 필수로 재선언한다.
   */
  'aria-label': string
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    variant = 'solid',
    size = 'md',
    colorScheme = 'primary',
    isLoading = false,
    isRound = false,
    disabled,
    className,
    children,
    type,
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || isLoading

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={isDisabled}
      className={cx(styles.iconButton, className)}
      data-variant={variant}
      data-size={size}
      data-scheme={colorScheme}
      data-round={isRound || undefined}
      data-disabled={isDisabled || undefined}
      aria-busy={isLoading || undefined}
      {...rest}
    >
      {/*
       * 로딩 중에는 아이콘을 완전히 스피너로 바꿔친다(Button처럼 나란히 두지 않는다) —
       * 아이콘 버튼은 children이 아이콘 하나뿐이라 스피너를 옆에 얹으면 두 개의
       * 도형이 겹쳐 보인다. 이름은 어차피 aria-label에서만 오므로 children을
       * 무엇으로 바꿔도 접근 가능한 이름은 그대로 유지된다.
       */}
      {isLoading ? <span className={styles.spinner} aria-hidden="true" /> : children}
    </button>
  )
})
