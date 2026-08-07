import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import styles from './Code.module.css'

export type CodeVariant = 'inline' | 'block'

export interface CodeProps extends HTMLAttributes<HTMLElement> {
  /** 문장 속 <code>인지, 독립된 코드 블록인지. 기본 'inline' */
  variant?: CodeVariant
  /**
   * 자식 엘리먼트를 대신 렌더링한다. block이라도 <pre><code> 이중 구조를 대신
   * 만들어주지 않는다 — asChild는 렌더 대상 태그 하나를 통째로 소비자에게 넘기는
   * 스위치라, 이미 자기 pre/code 구조를 가진 신택스 하이라이터를 감쌀 때를 위한
   * 것이다. 그 경우 구조의 시맨틱 책임도 소비자에게 넘어간다.
   */
  asChild?: boolean
}

/**
 * variant별로 렌더 대상 태그 자체가 다르다(inline: <code>, block: <pre>) — Button/Link와
 * 같은 이유로 ElementType 캐스트를 쓴다. 이렇게 하면 <pre>/<code>/Slot 세 갈래의 ref
 * 타입이 서로 좁혀지는 문제도 함께 피해간다.
 */
export const Code = forwardRef<HTMLElement, CodeProps>(function Code(
  { variant = 'inline', asChild = false, className, children, ...rest },
  ref,
) {
  // Heading과 동일한 이유로 표현식 전체를 `as ElementType`으로 캐스트한다 — const
  // 바인딩은 선언에 명시한 타입이 있어도 초기화식의 리터럴 타입('pre'/'code')을
  // 그대로 좁혀서 들고 있어, <Component ref={ref}>가 그 좁은 타입 중 가장 엄격한
  // 쪽(HTMLPreElement)의 ref 요구사항으로 타입 검사를 시도해 에러가 난다.
  const Component: ElementType = (asChild ? Slot : variant === 'block' ? 'pre' : 'code') as ElementType

  // block은 <pre> 안에 <code>를 중첩해야 "코드 블록"으로 인식된다(MDN이 권장하는
  // 패턴이자 스크린리더가 pre 단독보다 더 잘 구분하는 조합). asChild일 때는 이
  // 중첩을 강제하지 않는다 — Slot은 자식 정확히 하나만 클론할 수 있어 두 겹 구조를
  // 만들 방법이 없고, 애초에 asChild를 쓴다는 것 자체가 구조를 소비자에게 넘긴다는
  // 뜻이다.
  const content =
    !asChild && variant === 'block' ? (
      <code className={styles.blockInner}>{children}</code>
    ) : (
      children
    )

  return (
    <Component ref={ref} className={cx(styles.code, className)} data-variant={variant} {...rest}>
      {content}
    </Component>
  )
})
