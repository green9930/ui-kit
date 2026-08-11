'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './Divider.module.css'

export type DividerOrientation = 'horizontal' | 'vertical'
export type DividerVariant = 'solid' | 'dashed'

export interface DividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 방향. 기본 'horizontal' */
  orientation?: DividerOrientation
  /** 선 스타일. 기본 'solid' */
  variant?: DividerVariant
  /** 가운데 텍스트. 두 방향 모두 렌더된다(리뷰 라운드 1, Important 3) */
  label?: ReactNode
}

/**
 * label이 있을 때의 구조를 고른 이유(리뷰 라운드 1, Important 2 반영):
 *
 * separator는 accname의 "name from content" 대상이 아니라는 원래 전제는 맞다 —
 * 그리고 separator는 ARIA의 Presentational Children 목록에도 있어, role을 씌운
 * 채로 텍스트 자식을 넣으면 그 자식은 "삼켜질" 뿐 이름으로 읽히지도 않는다.
 * 하지만 이 사실에서 "그러니 role 자체를 떼자"는 결론은 따라오지 않는다 — separator는
 * Name From: author라서, aria-label/aria-labelledby로 이름을 붙이는 게 우회가 아니라
 * *정식으로 지원되는* 경로다. role을 떼버리면 화면에는 "OR"라는 텍스트만 있고,
 * 스크린리더 사용자에게는 구획을 나누는 경계선이라는 사실 자체가 통째로 사라진다
 * (앞선 라운드에서 실제로 그렇게 만들었던 실수).
 *
 * 그래서 label 유무와 무관하게 role="separator"를 유지한다:
 * - label이 없으면: 콘텐츠가 없으니 이름도 필요 없다.
 * - label이 있으면: `aria-label`(문자열일 때) 또는 `aria-labelledby`(ReactNode라
 *   렌더된 span을 직접 가리켜야 할 때)로 이름을 싣는다. 화면에 보이는 라벨 span은
 *   `aria-hidden="true"`를 명시로도 준다 — separator의 Presentational Children
 *   규칙이 이미 그걸 함의하지만, 일부 AT/브라우저 조합이 그 상속을 놓치는 경우까지
 *   막기 위한 이중 방어다(aria-labelledby는 대상이 숨겨져 있어도 accname 계산에
 *   그 텍스트를 그대로 쓴다 — 표준적으로 지원되는 "히든 텍스트를 이름으로 참조"
 *   패턴이다). 이름의 출처는 여전히 aria-label/aria-labelledby 하나뿐이므로 이중
 *   발화도 생기지 않는다.
 *
 * "가벼운 대안"(컨테이너는 role 없이 두고 장식용 span 하나에만 role="separator"를
 * 주는 방식)도 검토했지만 채택하지 않았다 — 그러면 구획 경계가 왼쪽 선 또는 오른쪽
 * 선 중 하나에만 걸리게 되어 "이 지점 전체가 구획의 경계"라는 사실이 애매해진다.
 * 컨테이너 하나가 경계 전체를 대표하는 지금 구조가 더 명확하다.
 *
 * label={ReactNode}는 이제 orientation과 무관하게 항상 렌더된다(Important 3) —
 * vertical + label을 조용히 지우던 이전 동작은 소비자가 넘긴 콘텐츠가 아무 신호
 * 없이 사라지는 디버깅 함정이었다. vertical에서는 텍스트를 회전시키지 않고 그대로
 * 눕혀 두 선 사이에 넣는다(꾸미지 않은 렌더링도 허용된다는 리뷰 지침을 그대로 따름) —
 * 세로로 돌린 텍스트는 이 배치 범위를 벗어난다.
 *
 * 네이티브 <hr>을 no-label 케이스에 쓰는 것도 고려했지만, <hr>은 자식을 가질 수
 * 없어 label 케이스와 서로 다른 엘리먼트 타입(hr vs div)이 되어 ref 타입이 갈린다.
 * 하나의 컴포넌트가 두 가지 태그로 렌더되는 것보다, div 하나로 통일하고 role만
 * 유지한 채 이름 속성만 조건부로 얹는 쪽(Radix Separator와 같은 패턴)이 소비자
 * 입장에서 더 예측 가능하다.
 */
export const Divider = forwardRef<HTMLDivElement, DividerProps>(function Divider(
  { orientation = 'horizontal', variant = 'solid', label, className, ...rest },
  ref,
) {
  const generatedId = useId()
  const hasLabel = label != null
  const isStringLabel = typeof label === 'string'
  // 문자열이면 aria-label 하나로 충분하다(엘리먼트 참조가 필요 없다). 문자열이
  // 아닌 ReactNode(예: 굵게 강조된 JSX)는 aria-label이 받을 수 없는 타입이라
  // aria-labelledby로 렌더된 span 자체를 가리킨다.
  const labelId = hasLabel && !isStringLabel ? `${generatedId}-label` : undefined

  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation={orientation === 'vertical' ? 'vertical' : undefined}
      aria-label={hasLabel && isStringLabel ? (label as string) : undefined}
      aria-labelledby={labelId}
      className={cx(hasLabel ? styles.withLabel : styles.divider, className)}
      data-orientation={orientation}
      data-variant={variant}
      {...rest}
    >
      {hasLabel ? (
        <>
          <span className={styles.line} aria-hidden="true" />
          <span id={labelId} className={styles.label} aria-hidden="true">
            {label}
          </span>
          <span className={styles.line} aria-hidden="true" />
        </>
      ) : null}
    </div>
  )
})
