// 'use client' 없음 — Stack과 같은 이유(스펙 §2). ScrollArea는 스펙 §3 표에 asChild가
// 없다 — 스크롤 컨테이너는 항상 div 하나로 충분하고, 시맨틱을 바꿀 이유가 없다.

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './ScrollArea.module.css'

export type ScrollAreaAxis = 'vertical' | 'horizontal' | 'both'

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  /** 스크롤을 허용할 축. 기본 'vertical' */
  axis?: ScrollAreaAxis
  /**
   * 스크롤이 시작되는 최대 높이. `12rem`, `400px`처럼 자유 CSS 길이를 받는다 —
   * Grid의 `minItemWidth`와 같은 이유(컴포넌트 주석 참고)로, "적당한 스크롤
   * 영역 높이"는 콘텐츠마다 달라 간격 토큰 사다리(최대 4rem)로 표현할 수 없는
   * 인스턴스별 런타임 값이다.
   */
  maxHeight?: string
  /**
   * 브라우저가 그리는 스크롤바를 시각적으로 숨긴다. 스크롤 동작 자체(휠·터치·
   * 키보드)와 포커스 가능성에는 영향을 주지 않는다 — 하드파트 결정은 아래
   * 컴포넌트 주석 참고.
   */
  hideScrollbar?: boolean
}

/**
 * 하드파트 — hideScrollbar와 키보드 접근성.
 *
 * 1. **모든 플랫폼에서 숨겨지는가**: 아니다, 그리고 그럴 필요도 없다고 판단했다.
 *    표준 트랙의 `scrollbar-width: none`(Firefox)과 WebKit 계열의
 *    `::-webkit-scrollbar { display: none }`(Chrome/Safari/신 Edge)를 함께
 *    선언한다 — 오늘 기준 에버그린 브라우저 전부를 사실상 커버한다. 이 두 API가
 *    없는 아주 오래된 브라우저는 스크롤바가 계속 보이는 채로 우아하게 저하될
 *    뿐이다(스크롤 자체는 멀쩡하다) — 그 상태를 "깨짐"이 아니라 허용된 폴백으로
 *    문서화한다. 브라우저 중립적인 숨김 표준 자체가 없으므로 "모든 플랫폼"을
 *    약속할 방법이 없다.
 * 2. **키보드 스크롤과 포커스**: hideScrollbar 여부와 무관하게 스크롤 영역
 *    자체에 항상 `tabIndex={0}`을 기본으로 준다(소비자가 명시적으로 다른 값을
 *    넘기면 그 값이 이긴다). 네이티브 `overflow: auto` 요소는 `tabIndex` 없이는
 *    탭 순서에 들어오지 않아 키보드 사용자가 화살표/Page 키로 스크롤할 방법이
 *    아예 없어진다 — 스크롤바가 보이든 숨겨지든 이 문제는 동일하므로 항상
 *    켜둔다. `hideScrollbar`는 순수하게 시각적 표시만 지우고 `overflow`나
 *    `pointer-events`는 절대 건드리지 않으므로, 휠/터치/키보드 스크롤은 세 경우
 *    모두 그대로 동작한다.
 *
 *    (Fix round 1 M1) 이 무조건 켜기에는 대가가 있다 — 내용이 넘치지 않아 실제로
 *    스크롤할 게 없는 ScrollArea도 똑같이 `tabIndex=0`을 받아 "눌러도 아무 일도
 *    안 일어나는" 죽은 탭 정지가 된다. 넘치는지 미리 재서 그때만 tabIndex를 켜는
 *    "측정 후 토글" 방식이 더 정확하겠지만, 그러려면 레이아웃을 재서(예:
 *    `scrollHeight > clientHeight`) 커밋 후에 값을 넣는 `useEffect`/`useLayoutEffect`가
 *    필요하고, 그 훅 하나가 이 컴포넌트에만 `'use client'`를 강제해 이 배치의
 *    핵심 전제(서버에서 렌더된다, 스펙 §2)를 깬다 — Sticky의 조상-overflow 감지를
 *    포기한 것과 같은 트레이드오프이고, 같은 이유로 여기서도 포기한다. 대신 이
 *    무조건성을 여기 명시해 둔다. 또한 이 엘리먼트는 스크린리더에 알릴 접근
 *    가능한 이름이 기본으로 없다 — 소비자가 `aria-label`(또는 `aria-labelledby`)을
 *    직접 주는 것을 권장하며, 강제하지는 않는다(내용이 무엇인지는 이 컴포넌트가
 *    알 방법이 없다).
 */
export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { axis = 'vertical', maxHeight, hideScrollbar = false, tabIndex, className, style, children, ...rest },
  ref,
) {
  const resolvedStyle = {
    ...style,
    ...(maxHeight === undefined ? {} : { '--uikit-scrollarea-max-height': maxHeight }),
  } as CSSProperties

  return (
    <div
      ref={ref}
      tabIndex={tabIndex ?? 0}
      className={cx(styles.scrollArea, className)}
      style={resolvedStyle}
      data-axis={axis}
      data-hide-scrollbar={hideScrollbar || undefined}
      {...rest}
    >
      {children}
    </div>
  )
})
