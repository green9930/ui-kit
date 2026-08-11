'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './Code.module.css'

export type CodeVariant = 'inline' | 'block'

export interface CodeProps extends HTMLAttributes<HTMLElement> {
  /** 문장 속 <code>인지, 독립된 코드 블록인지. 기본 'inline' */
  variant?: CodeVariant
}

/**
 * asChild는 갖지 않는다(스펙 §4-2 2026-08-07 판정) — 구조적으로는 가능하지만
 * 지금 바꿀 이유가 마땅치 않고, npm 공개 배포라 한번 내보낸 API는 영원히 지원해야
 * 한다. 나중에 여는 건 비파괴적이지만 지금 여는 건 되돌릴 수 없는 결정이라 미룬다.
 *
 * variant별로 렌더 대상 태그 자체가 다르다(inline: <code>, block: <pre>) — Button/Link와
 * 같은 이유로 ElementType 캐스트를 쓴다. const 바인딩은 선언에 명시한 타입이 있어도
 * 초기화식의 리터럴 타입('pre'/'code')을 그대로 좁혀서 들고 있어, ref 타입 검사가
 * 두 갈래 중 더 엄격한 쪽(HTMLPreElement) 기준으로 돌아 컴파일이 깨진다.
 */
export const Code = forwardRef<HTMLElement, CodeProps>(function Code(
  { variant = 'inline', className, children, ...rest },
  ref,
) {
  const Component: ElementType = (variant === 'block' ? 'pre' : 'code') as ElementType

  // block은 <pre> 안에 <code>를 중첩해야 "코드 블록"으로 인식된다(MDN이 권장하는
  // 패턴이자 스크린리더가 pre 단독보다 더 잘 구분하는 조합).
  const content =
    variant === 'block' ? <code className={styles.blockInner}>{children}</code> : children

  return (
    <Component ref={ref} className={cx(styles.code, className)} data-variant={variant} {...rest}>
      {content}
    </Component>
  )
})
