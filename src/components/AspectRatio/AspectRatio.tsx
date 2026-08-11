'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './AspectRatio.module.css'

export interface AspectRatioProps extends HTMLAttributes<HTMLDivElement> {
  /** 가로/세로 비율(가로 나누기 세로). 기본 16/9 */
  ratio?: number
}

/**
 * ratio는 CSS `aspect-ratio` 단독으로 구현한다(스펙 §4-5) — padding-bottom
 * 트릭이나 절대 위치 오버레이 같은 폴리필이 필요 없다. 값이 컴포넌트 CSS에
 * 하드코딩된 치수가 아니라 소비자가 매번 다르게 넘기는 런타임 값이라, 이걸
 * tokens.css에 올리는 건 의미가 없다 — "고정 치수는 토큰으로" 규약은 디자인이
 * 정한 상수를 위한 것이고, ratio는 그 반대(소비자가 정하는 값)다. CSS 변수로
 * 인스턴스에 실어 스타일시트는 `var(--uikit-aspect-ratio, 16 / 9)`만 읽는다.
 *
 * ratio를 안 주면 이 인라인 style에는 `--uikit-aspect-ratio`가 아예 없다 — 커스텀
 * 프로퍼티는 상속되므로, 그 경우 조상 엘리먼트가 같은 이름을 선언해뒀다면 그 값이
 * 새어 들어온다(AspectRatio.module.css 주석 참고, 리뷰 라운드 1 M12).
 */
export const AspectRatio = forwardRef<HTMLDivElement, AspectRatioProps>(function AspectRatio(
  { ratio, style, className, children, ...rest },
  ref,
) {
  // CSSProperties 타입에는 커스텀 프로퍼티 키가 없어 캐스트가 필요하다 — Button/Badge의
  // ElementType 캐스트와 같은 성격의, 공개 타입은 그대로 두고 로컬 구현에서만 우회하는 경우다.
  const resolvedStyle = {
    ...style,
    ...(ratio === undefined ? {} : { '--uikit-aspect-ratio': ratio }),
  } as CSSProperties

  return (
    <div ref={ref} className={cx(styles.aspectRatio, className)} style={resolvedStyle} {...rest}>
      {children}
    </div>
  )
})
