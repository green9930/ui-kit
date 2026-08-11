'use client'

// 이 파일은 모듈 최상위에서 forwardRef를 호출한다. React 패키지의 react-server
// 진입점(Server Component가 쓰는 조건부 export)에는 forwardRef가 없어서(실측 확인),
// Server Component가 이 파일을 import하면 그 지점에서 바로 터진다. 클라이언트 경계를
// 컴포넌트가 직접 선언해 소비자가 자기 파일에 'use client'를 붙여 우회할 필요를 없앤다.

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
