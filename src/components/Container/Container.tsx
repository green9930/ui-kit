// 'use client' 없음 — Stack과 같은 이유(스펙 §2).

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import { Slot } from '../../utils/Slot'
import { spaceVar, type SpaceToken } from '../../utils/spaceToken'
import '../../styles/tokens.css'
import styles from './Container.module.css'

export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * 최대 폭 단계. --uikit-container-{sm,md,lg,xl}(640/768/1024/1280px, 스펙 §3)에
   * 대응하고 'full'은 max-width: none이다. 기본은 'lg' — 스펙이 기본값을 정하지
   * 않아 직접 골랐다: sm/md/lg/xl 네 유한 단계 중 가운데보다 한 단계 큰 값으로,
   * 본문 컨테이너로 흔히 쓰이는 폭(1024px)이라 "정하지 않고 그냥 감싸기만 했다"는
   * 경우의 기본값으로 과하게 좁지도 넓지도 않다.
   */
  size?: ContainerSize
  /** 안쪽 여백. 토큰 키만 받는다 */
  padding?: SpaceToken
  /** 가운데 정렬(margin-inline: auto) 여부. 기본 참 */
  centered?: boolean
  /** 자식 엘리먼트를 대신 렌더링한다. `<Container asChild><main>…</main></Container>`처럼
   *  페이지 껍데기에 시맨틱 태그를 직접 쓸 수 있다 */
  asChild?: boolean
}

export const Container = forwardRef<HTMLDivElement, ContainerProps>(function Container(
  { size = 'lg', padding, centered = true, asChild = false, className, style, children, ...rest },
  ref,
) {
  const Component: ElementType = asChild ? Slot : 'div'

  const resolvedStyle = {
    ...style,
    ...(padding === undefined ? {} : { '--uikit-container-padding': spaceVar(padding) }),
  } as CSSProperties

  return (
    <Component
      ref={ref}
      className={cx(styles.container, className)}
      style={resolvedStyle}
      data-size={size}
      data-centered={centered ? undefined : 'false'}
      {...rest}
    >
      {children}
    </Component>
  )
})
