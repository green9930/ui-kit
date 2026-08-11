'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import {
  cloneElement,
  forwardRef,
  isValidElement,
  type AnchorHTMLAttributes,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import type { ColorScheme } from '../../types'
import '../../styles/tokens.css'
import styles from './Link.module.css'

export type LinkVariant = 'inline' | 'standalone'
export type LinkUnderline = 'always' | 'hover' | 'none'

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** 문장 속에 흐르는지, 독립된 요소인지. 기본 'inline' */
  variant?: LinkVariant
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /** 외부 링크 표시. 아이콘을 덧붙이고 rel에 noopener/noreferrer를 보탠다 */
  isExternal?: boolean
  /**
   * 밑줄 표시 시점. 기본값은 variant에 따라 갈린다 — inline은 'always', standalone은
   * 'hover'. 본문 속 링크는 색만으로 구분하면 WCAG가 요구하는 비색상 신호가 없어
   * 항상 밑줄이 필요하지만, 독립된 링크는 배치·공백만으로 이미 클릭 가능해 보이므로
   * 밑줄을 hover 시에만 더해 과한 장식을 피한다.
   */
  underline?: LinkUnderline
  /** 자식 엘리먼트를 대신 렌더링한다(예: Next.js/React Router의 Link) */
  asChild?: boolean
}

function mergeRelTokens(existing: string | undefined, addition: string): string {
  const tokens = new Set(existing ? existing.split(/\s+/).filter(Boolean) : [])
  for (const token of addition.split(/\s+/)) tokens.add(token)
  return Array.from(tokens).join(' ')
}

const ExternalIcon = () => (
  <svg
    className={styles.externalIcon}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M6.5 3.5h6v6M12.5 3.5 3.5 12.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  {
    variant = 'inline',
    colorScheme = 'primary',
    isExternal = false,
    underline = variant === 'inline' ? 'always' : 'hover',
    asChild = false,
    className,
    children,
    rel,
    target,
    ...rest
  },
  ref,
) {
  // Button과 동일한 이유로 ElementType 캐스트를 쓴다 — asChild 분기의 유니온 타입
  // 문제를 피하기 위한 로컬 구현 세부사항이고, LinkProps는 그대로 공개 API로 남는다.
  const Component: ElementType = asChild ? Slot : 'a'

  // isExternal이 rel/target을 통째로 덮어쓰면 소비자가 이미 넘긴 값을 잃는다.
  // target은 명시값이 있으면 그대로 두고(??, 빈 문자열도 유효한 명시값으로 존중),
  // rel은 토큰 집합으로 합쳐 noopener/noreferrer를 보탠다 — "보탠다"와 "덮어쓴다"는
  // isExternal이 false일 때는 아무것도 하지 않고 원래 rel/target을 그대로 둔다.
  const externalLinkProps = isExternal
    ? { target: target ?? '_blank', rel: mergeRelTokens(rel, 'noopener noreferrer') }
    : { target, rel }

  const externalIcon = isExternal ? <ExternalIcon /> : null

  // asChild + isExternal 조합은 Button의 asChild + isLoading과 같은 문제를 갖는다 —
  // Slot은 자식 엘리먼트 정확히 하나를 클론해야 하므로, 아이콘을 형제로 얹으면
  // children이 배열이 되어 클론 대상이 사라진다. 그래서 아이콘을 자식 "안쪽" 맨
  // 끝에 주입한다.
  //
  // rel/target도 반드시 여기서, 우리 자신의 cloneElement로 합쳐야 한다 — Slot의
  // mergeProps는 평범한 키(className/style/onX가 아닌 것)에서 자식이 이미 가진
  // 값을 그대로 이기게 한다. 그래서 자식이 자기 rel을 직접 들고 있으면(Slot에 도달하기
  // *전의* 원래 값) Slot을 거친 뒤 우리가 계산한 rel/target은 통째로 버려진다. 해법은
  // Slot에게 넘기기 전에 이 자식을 우리가 먼저 복제해, "합쳐진" rel/target을 그
  // 자식 자신의 prop으로 박아두는 것이다 — Slot이 나중에 "자식 값이 이긴다"고
  // 판단해도, 그 자식 값이 이미 우리가 합친 결과이므로 원하는 값이 그대로 살아남는다.
  let content: ReactNode
  if (asChild) {
    if (isExternal && isValidElement(children)) {
      const child = children as ReactElement<{
        children?: ReactNode
        rel?: string
        target?: string
      }>
      // 자식이 직접 든 rel/target을 우선 기준으로 삼는다(더 구체적인 값) — 없으면
      // Link 자신에게 넘어온 rel/target으로 떨어진다. 어느 쪽이든 noopener/noreferrer는
      // 대체되지 않고 보태진다.
      content = cloneElement(
        child,
        {
          rel: mergeRelTokens(child.props.rel ?? rel, 'noopener noreferrer'),
          target: child.props.target ?? target ?? '_blank',
        },
        child.props.children,
        externalIcon,
      )
    } else {
      content = children
    }
  } else {
    content = (
      <>
        {children}
        {externalIcon}
      </>
    )
  }

  return (
    <Component
      ref={ref}
      className={cx(styles.link, className)}
      data-variant={variant}
      data-scheme={colorScheme}
      data-underline={underline}
      data-external={isExternal || undefined}
      {...rest}
      {...externalLinkProps}
    >
      {content}
    </Component>
  )
})
