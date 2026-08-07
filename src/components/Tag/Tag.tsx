import { forwardRef, type HTMLAttributes, type MouseEvent } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import styles from './Tag.module.css'

/** Badge와 같은 이름·같은 세 값이지만 Badge.tsx를 import하지 않는다(Tier 1 컴포넌트
 *  간 import 금지) — 축이 같다는 사실과 코드를 공유하지 않는다는 규약은 별개다. */
export type TagVariant = 'solid' | 'subtle' | 'outline'

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  /** 시각적 강조 단계. 기본 'subtle' — Badge와 같은 기본값 근거를 공유한다 */
  variant?: TagVariant
  /** height 기준 크기 단계. 기본 'md'. Badge와 같은 --uikit-badge-height-* 사다리를 쓴다 */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 완전히 둥근 pill 모양으로 만든다 */
  isRound?: boolean
  /** 제거 콜백. 이 값이 있을 때만 X 버튼이 렌더된다 — Badge와 Tag를 가르는 유일한 축 */
  onRemove?: () => void
  /**
   * §4-3 표의 "그 외 props" 칸에는 없지만 같은 행의 "상태" 칸이 "disabled"를 요구한다.
   * Tag는 <span> 루트라 네이티브 disabled 속성으로 도달할 방법이 없고, 이 prop
   * 없이는 그 상태 자체에 도달할 경로가 없다 — isX 네이밍 관례를 따라 추가했다.
   * (판단 근거는 task-4-report.md 참고.) 켜지면 제거 버튼이 disabled가 되고
   * Tag 전체가 비활성 색으로 가라앉는다.
   */
  isDisabled?: boolean
}

const RemoveIcon = () => (
  <svg className={styles.removeIcon} viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path
      d="M2.5 2.5l7 7M9.5 2.5l-7 7"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
)

/**
 * asChild를 갖지 않는다 — Badge/Text/Heading/Code/Kbd와 달리 Tag는 onRemove가 있을 때
 * 진짜 인터랙티브한 <button>을 형제로 그린다. Link/Button이 하듯 소비자의 asChild
 * 루트 "안쪽"에 그 버튼을 주입하는 것은 기술적으로는 가능하지만, 소비자가 asChild로
 * 넣은 루트가 <a>처럼 그 자체로 인터랙티브 엘리먼트라면 button-in-anchor라는 유효하지
 * 않은 중첩이 생긴다(HTML 스펙상 interactive content는 다른 interactive content를
 * 포함할 수 없다). Badge/Icon 등은 이런 충돌이 구조적으로 발생하지 않아 asChild가
 * 안전하지만, Tag는 onRemove 유무에 따라 같은 컴포넌트가 안전할 때도 있고 위험할
 * 때도 있어 축을 아예 열지 않는 것이 낫다고 판단했다.
 */
export const Tag = forwardRef<HTMLSpanElement, TagProps>(function Tag(
  {
    variant = 'subtle',
    size = 'md',
    colorScheme = 'primary',
    isRound = false,
    onRemove,
    isDisabled = false,
    className,
    children,
    ...rest
  },
  ref,
) {
  // children이 순수 문자열일 때만 "{라벨} 삭제"로 구체화한다. 목록에 태그가 여러 개
  // 있을 때 제거 버튼이 전부 "삭제"라는 같은 이름으로 읽히는 문제를 가장 흔한
  // 경우(문자열 라벨)에서는 없앤다. children이 아이콘을 섞은 ReactNode 트리라면
  // 신뢰할 수 있게 문자열화할 방법이 없어 일반 라벨로 떨어진다.
  const removeLabel = typeof children === 'string' ? `${children} 삭제` : '태그 삭제'

  const handleRemoveClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Tag 루트에 소비자가 자기 onClick(예: "태그 클릭 = 선택")을 얹었을 수 있다.
    // 제거 버튼 클릭이 그 핸들러까지 버블링하면 "삭제"가 "선택"으로도 해석돼
    // 두 의미가 충돌한다 — 그래서 여기서 막는다.
    event.stopPropagation()
    onRemove?.()
  }

  return (
    <span
      ref={ref}
      className={cx(styles.tag, className)}
      data-variant={variant}
      data-size={size}
      data-scheme={colorScheme}
      data-round={isRound || undefined}
      data-disabled={isDisabled || undefined}
      {...rest}
    >
      <span className={styles.label}>{children}</span>
      {onRemove ? (
        <button
          type="button"
          className={styles.removeButton}
          aria-label={removeLabel}
          disabled={isDisabled}
          onClick={handleRemoveClick}
        >
          <RemoveIcon />
        </button>
      ) : null}
    </span>
  )
})
