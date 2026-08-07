import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../utils/cx'
import styles from './Divider.module.css'

export type DividerOrientation = 'horizontal' | 'vertical'
export type DividerVariant = 'solid' | 'dashed'

export interface DividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 방향. 기본 'horizontal' */
  orientation?: DividerOrientation
  /** 선 스타일. 기본 'solid' */
  variant?: DividerVariant
  /** 가운데 텍스트. horizontal에서만 렌더된다(아래 주석 참고) */
  label?: ReactNode
}

/**
 * label이 있을 때의 구조를 고른 이유(§4-4 "가장 미묘한 지점"):
 *
 * ARIA separator role은 accname의 "name from content" 대상이 아니고(Spinner와
 * 같은 이유), separator 자체도 텍스트를 담는 용도가 아니다 — <hr>이 애초에 자식을
 * 가질 수 없는 void 엘리먼트인 것도 같은 근거다. 그래서 컨테이너 하나에 role="separator"를
 * 씌우면서 동시에 그 안에 진짜 텍스트를 넣는 조합("OR" 같은 라벨을 separator 자체의
 * 이름으로 만들려는 시도)은 애초에 시도했다가 기각했다 — ARIA 스펙과 맞지 않는 걸
 * "그렇게 보이도록" 억지로 만드는 것이기 때문이다.
 *
 * 대신 두 가지 서로 다른 것을 구분한다:
 * - label이 없으면: 진짜 구조적 구분선이다. role="separator"를 그대로 쓴다(콘텐츠가
 *   없으니 이름 문제 자체가 생기지 않는다).
 * - label이 있으면: 이건 사실 "구분선"이 아니라 "양옆에 장식용 선을 두른 텍스트"다
 *   (예: "─── OR ───"). role을 아예 씌우지 않는다 — 컨테이너는 평범한 그룹이고, 라벨은
 *   평범하게 노출된 텍스트로 스크린리더가 그냥 읽는다. 장식용 선(양쪽 span)만
 *   aria-hidden으로 접근성 트리에서 뺀다. 이게 "의미적으로 정직한" 선택이다 — 있는
 *   그대로: 텍스트 하나 + 장식 두 개.
 *
 * 네이티브 <hr>을 no-label 케이스에 쓰는 것도 고려했지만, <hr>은 자식을 가질 수
 * 없어 label 케이스와 서로 다른 엘리먼트 타입(hr vs div)이 되어 ref 타입이 갈린다.
 * 하나의 컴포넌트가 두 가지 태그로 렌더되는 것보다, div 하나로 통일하고 role만
 * 토글하는 쪽(Radix Separator와 같은 패턴)이 소비자 입장에서 더 예측 가능하다.
 */
export const Divider = forwardRef<HTMLDivElement, DividerProps>(function Divider(
  { orientation = 'horizontal', variant = 'solid', label, className, ...rest },
  ref,
) {
  // vertical + label은 지원하지 않는다 — 1px 두께의 세로 선 안에 가로로 읽히는
  // 텍스트를 중앙 정렬하려면 글자를 세로로 돌려야 하는데, Tier 1 범위를 벗어나는
  // 실질 수요가 없는 조합이라 label을 label이 없었던 것처럼 무시한다.
  const showLabel = label != null && orientation === 'horizontal'

  return (
    <div
      ref={ref}
      role={showLabel ? undefined : 'separator'}
      aria-orientation={!showLabel && orientation === 'vertical' ? 'vertical' : undefined}
      className={cx(showLabel ? styles.withLabel : styles.divider, className)}
      data-orientation={orientation}
      data-variant={variant}
      {...rest}
    >
      {showLabel ? (
        <>
          <span className={styles.line} aria-hidden="true" />
          <span className={styles.label}>{label}</span>
          <span className={styles.line} aria-hidden="true" />
        </>
      ) : null}
    </div>
  )
})
