'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import '../../styles/tokens.css'
import styles from './VisuallyHidden.module.css'

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLElement> {
  /** 자기 엘리먼트(기본 span) 대신 자식 엘리먼트에 클립 스타일을 얹는다 —
   *  예: 이미 존재하는 포커서블한 엘리먼트를 시각적으로만 숨기되 포커스/클릭은
   *  그대로 받게 한다 */
  asChild?: boolean
}

/**
 * §4-5 표는 asChild 하나만 명시한다. 그렇다고 asChild 전용(Icon처럼 자기 렌더
 * 경로가 없는 컴포넌트)은 아니다 — Icon의 §4-3 행은 "asChild 전용"이라고 못박혀
 * 있지만 VisuallyHidden 행은 그런 표시가 없다. 그래서 Badge/Link/Button과 같은
 * "기본은 자기 엘리먼트(span), asChild면 자식에 위임" 이중 모드로 구현한다 —
 * 소비자가 시각적으로 감춘 새 span 하나를 더 만들 수도 있고, 이미 있는 포커서블
 * 엘리먼트 위에 그대로 얹을 수도 있다.
 *
 * 클립 기법은 Switch/Checkbox가 네이티브 input을 숨길 때 쓰는 것과 동일하다
 * (VisuallyHidden.module.css 참고) — display:none/visibility:hidden이 아니라
 * position:absolute + clip이라 접근성 트리에는 남고, 포커서블한 내용이면 포커스도
 * 그대로 받는다.
 *
 * 이 클립은 무조건적이다 — 포커스를 받는다고 스스로 풀리지 않는다(리뷰 라운드 1
 * M7: 이전 문서는 "스킵 링크"를 예시로 들었는데, 스킵 링크는 포커스를 받으면 화면에
 * 다시 나타나야 의미가 있고 이 컴포넌트에는 그 탈출 경로가 없다 — 그대로 두면
 * 동작하지 않는 스킵 링크를 만드는 오해를 산다). §4-5는 asChild만 부여했으므로
 * focus-reveal용 prop을 새로 추가하지 않는다 — 포커스 시 다시 보여야 하는 용도라면
 * 소비자가 자기 스타일시트에 `:focus` 오버라이드를 직접 얹어야 한다.
 */
export const VisuallyHidden = forwardRef<HTMLElement, VisuallyHiddenProps>(function VisuallyHidden(
  { asChild = false, className, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'span'

  return (
    <Component ref={ref} className={cx(styles.visuallyHidden, className)} {...rest}>
      {children}
    </Component>
  )
})
