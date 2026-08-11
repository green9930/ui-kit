'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type HTMLAttributes, type MouseEvent } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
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
   * 제거 버튼의 접근 가능한 이름을 완전히 대신한다(있으면 자동 계산을 건너뛴다).
   * 기본값은 영어다(Fix 1 I2) — 이 라이브러리의 다른 모든 사용자向 문자열이
   * 영어이고 오버라이드 가능하다(§4-4 Spinner의 `label` 기본값이 "Loading"인 것과
   * 같은 근거). 이전 버전은 한국어 문자열을 하드코딩해 소비자가 로컬라이즈할
   * 방법이 전혀 없었다.
   */
  removeLabel?: string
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
 * asChild를 갖지 않는다(스펙 §4-2에도 없다) — Badge와 달리 Tag는 onRemove가 있을 때
 * 진짜 인터랙티브한 <button>을 형제로 그린다. Link/Button이 하듯 소비자의 asChild
 * 루트 "안쪽"에 그 버튼을 주입하는 것은 기술적으로는 가능하지만, 소비자가 asChild로
 * 넣은 루트가 <a>처럼 그 자체로 인터랙티브 엘리먼트라면 button-in-anchor라는 유효하지
 * 않은 중첩이 생긴다(HTML 스펙상 interactive content는 다른 interactive content를
 * 포함할 수 없다). Badge는 이런 충돌이 구조적으로 발생하지 않아 asChild가 안전하지만,
 * Tag는 onRemove 유무에 따라 같은 컴포넌트가 안전할 때도 있고 위험할 때도 있어 축을
 * 아예 열지 않는 것이 낫다고 판단했다.
 */
export const Tag = forwardRef<HTMLSpanElement, TagProps>(function Tag(
  {
    variant = 'subtle',
    size = 'md',
    colorScheme = 'primary',
    isRound = false,
    onRemove,
    removeLabel,
    isDisabled = false,
    className,
    children,
    ...rest
  },
  ref,
) {
  // children이 순수 문자열일 때만 "Remove {라벨}"로 구체화한다. 목록에 태그가 여러
  // 개 있을 때 제거 버튼이 전부 같은 이름으로 읽히는 문제를 가장 흔한 경우(문자열
  // 라벨)에서는 없앤다. children이 아이콘을 섞은 ReactNode 트리라면 신뢰할 수
  // 있게 문자열화할 방법이 없어 일반 라벨로 떨어진다. removeLabel을 소비자가
  // 직접 넘겼으면 이 계산 자체를 건너뛰고 그 값을 그대로 쓴다.
  const resolvedRemoveLabel =
    removeLabel ?? (typeof children === 'string' ? `Remove ${children}` : 'Remove tag')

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
      // onRemove가 있을 때만 켠다 — 이 값이 있어야 트레일링 패딩이 제거 버튼용으로
      // 줄어든다(Fix 1 I1). 없으면 Badge와 완전히 같은 padding-inline을 쓴다.
      data-removable={onRemove ? true : undefined}
      {...rest}
    >
      <span className={styles.label}>{children}</span>
      {onRemove ? (
        <button
          type="button"
          className={styles.removeButton}
          aria-label={resolvedRemoveLabel}
          disabled={isDisabled}
          onClick={handleRemoveClick}
        >
          <RemoveIcon />
        </button>
      ) : null}
    </span>
  )
})
