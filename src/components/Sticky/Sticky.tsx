// 'use client' 없음 — Stack과 같은 이유(스펙 §2). Sticky는 스펙 §3 표에 asChild가
// 없다 — 스티키 헤더/사이드바는 항상 div 하나로 충분하다.

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './Sticky.module.css'

export type StickyPosition = 'top' | 'bottom'

/** tokens.css의 --uikit-z-* 사다리와 1:1 대응한다. --uikit-z-sticky가 이 컴포넌트를
 *  위해 이미 예약돼 있어(Foundation 단계) 기본값으로 그대로 쓴다. */
export type StickyZIndex =
  | 'base'
  | 'dropdown'
  | 'sticky'
  | 'overlay'
  | 'modal'
  | 'popover'
  | 'toast'
  | 'tooltip'

export interface StickyProps extends HTMLAttributes<HTMLDivElement> {
  /** 붙는 방향. 기본 'top' */
  position?: StickyPosition
  /** 뷰포트 가장자리에서 얼마나 떨어져 붙을지. 토큰 키만 받는다 */
  offset?: SpaceToken
  /** z-index 단계. 기본 'sticky'(--uikit-z-sticky) */
  zIndex?: StickyZIndex
}

/**
 * 하드파트 — `position: sticky`는 두 조건에서 조용히 실패한다: (1) 스크롤
 * 컨테이너와 이 엘리먼트 사이의 어떤 조상이든 `overflow`가 `visible`이 아니면
 * (특히 `hidden`) 고정 자체가 막히거나 스크롤 컨테이너가 소비자 의도와 다른
 * 조상으로 바뀐다, (2) 이 엘리먼트의 부모가 엘리먼트 자신보다 크지 않으면
 * (움직일 여유 공간이 없으면) 눈에 보이는 "붙는" 효과 자체가 생기지 않는다.
 *
 * 이 컴포넌트가 그걸 고칠 방법은 없다 — 원인이 전부 **조상**의 스타일에 있고,
 * Sticky는 자기 자신에게만 스타일을 건다(다른 모든 Tier 2 컴포넌트와 같은
 * 경계). 런타임에 조상을 순회해 overflow를 검사하고 경고하는 방법은 있지만
 * (`useEffect` + DOM 순회) 그러려면 훅이 필요해 이 컴포넌트만 `'use client'`를
 * 갖게 되고, 그 순간 이 배치 전체의 요점(레이아웃은 서버에서 렌더된다, 스펙 §2)이
 * 이 컴포넌트 하나 때문에 깨진다 — 감지 기능 하나를 위해 트레이드오프할 가치가
 * 없다고 판단해 감지 코드를 넣지 않기로 했다. 대신 이 조건 두 가지를 컴포넌트
 * 문서(TSDoc, 이 주석 — IDE 툴팁으로 노출됨)와 Storybook 문서에 명시해, "왜 안
 * 붙지"를 소비자가 스스로 체크리스트로 확인하게 한다.
 */
export const Sticky = forwardRef<HTMLDivElement, StickyProps>(function Sticky(
  { position = 'top', offset, zIndex = 'sticky', className, style, children, ...rest },
  ref,
) {
  const resolvedStyle = {
    ...style,
    '--uikit-sticky-z-index': `var(--uikit-z-${zIndex})`,
    ...(offset === undefined ? {} : { '--uikit-sticky-offset': spaceVar(offset) }),
  } as CSSProperties

  return (
    <div
      ref={ref}
      className={cx(styles.sticky, className)}
      style={resolvedStyle}
      data-position={position}
      {...rest}
    >
      {children}
    </div>
  )
})
