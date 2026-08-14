// 'use client' 없음 — Container/Stack과 같은 이유(스펙 §5). 훅도 상태도 없고, 걸리는
// react 트리거는 forwardRef 하나뿐이라 verify-use-client.mjs의 예외 술어를 만족한다.

import { forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import '../../styles/tokens.css'
import styles from './Card.module.css'

/**
 * Badge/Tag의 `solid | subtle | outline`을 재사용하지 않고 새로 선언한다(스펙 §2-1).
 * 저 축이 뜻하는 것은 **색 농도**(solid = 스킴 색이 꽉 찬 배경)인데 Card의 축은
 * **떠 있는 정도**다. 이름이 같고 의미가 다르면 소비자가 매번 어느 쪽인지 확인해야
 * 한다. Badge가 `Variant`를 재사용하지 않고 `BadgeVariant`를 선언한 것과 같은 판단이다.
 */
export type CardVariant = 'outline' | 'elevated' | 'filled'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * 표면이 떠 있는 정도. 기본 'outline' — 세 값 중 배경 위에서 가장 조용하고,
   * elevated처럼 그림자를 쌓지도 filled처럼 다른 면 색을 쓰지도 않아 "무엇도
   * 고르지 않은" 경우의 기본으로 적절하다.
   */
  variant?: CardVariant
  /** 자식 엘리먼트를 대신 렌더링한다. `<Card asChild><article>…`처럼 시맨틱 태그를
   *  직접 고르거나 `<Card asChild><a href>`로 클릭 가능한 카드를 만든다(스펙 §2-4 —
   *  라이브러리는 `interactive` prop을 제공하지 않는다) */
  asChild?: boolean
}

/**
 * Card는 **표면만 그린다 — 자신에게 `padding` prop이 없다**(스펙 §2-2). 여백은
 * `CardHeader`/`CardBody`/`CardFooter`가 각자 갖는다. 이유는 full-bleed다: Card에
 * 여백이 있으면 카드 상단 전면 이미지를 넣을 수 없고 좌우에 항상 여백이 남는다.
 *
 * 대가로 `<Card>텍스트</Card>`처럼 하위 컴포넌트 없이 쓰면 텍스트가 테두리에 붙는다.
 * 이건 버그가 아니라 규약이다.
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { variant = 'outline', asChild = false, className, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  return (
    <Component ref={ref} className={cx(styles.card, className)} data-variant={variant} {...rest}>
      {children}
    </Component>
  )
})
