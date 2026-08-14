// 'use client' 없음 — Card/Container와 같은 이유(스펙 §5). 훅도 상태도 없고, 스펙 §3-3에
// 따라 닫기 버튼(= onClick)도 만들지 않으며, asChild조차 없어(스펙 §3-4) Slot을 타지도
// 않는다. 걸리는 react 트리거는 forwardRef 하나뿐이라 verify-use-client.mjs의 예외 술어를
// 만족한다.

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme } from '../../types'
import '../../styles/tokens.css'
import styles from './Alert.module.css'

/**
 * Badge/Tag의 `solid | subtle | outline`과 **같은 어휘를 의도적으로 재사용한다**(스펙 §3-1).
 * Card가 재사용을 거부한 것(§2-1)과 모순이 아니다 — 판단 기준은 "이름이 같으면 의미도
 * 같은가"이고, Alert의 축은 Badge와 똑같이 색 농도이며 읽는 스킴 슬롯까지 완전히 같다.
 *
 * 그래도 `BadgeVariant`를 import하지 않고 여기서 새로 선언한다(컴포넌트끼리 import 금지).
 * `types.ts`의 공통 타입으로 올리지 않은 이유는 `FontWeight`의 선례가 성립하는 조건이
 * 여기서는 성립하지 않기 때문이다: `FontWeight`는 Text와 Heading **둘 다**가 읽어서
 * 중복 선언을 없앴지만, 새 공통 타입을 만들어도 읽는 곳은 Alert 하나뿐이라(Badge/Tag는
 * 이미 `BadgeVariant`/`TagVariant`를 공개 API로 내보내고 있어 그쪽을 갈아끼우는 것은
 * 이 태스크 범위 밖의 파괴적 변경이다) 공통 파일에 두면 "공유되지 않는 공유 타입"이
 * 하나 늘 뿐이다.
 */
export type AlertVariant = 'subtle' | 'outline' | 'solid'

/**
 * `announce`가 만드는 role. `colorScheme`은 여기에 전혀 관여하지 않는다 —
 * `colorScheme="danger"`가 자동으로 라이브 리전이 되지 않는다(스펙 §3-2).
 */
const ROLE_BY_ANNOUNCE = {
  polite: 'status',
  assertive: 'alert',
} as const

/**
 * 네이티브 `title`(툴팁 문자열)을 제외하고 확장한다. 스펙 §3-4가 정한 prop 이름이
 * `title`이고 값은 `ReactNode`라 두 타입이 충돌한다(`string | undefined` vs `ReactNode`).
 * 이 저장소에는 같은 이유로 네이티브 속성을 덜어낸 선례가 여럿 있다(Input/Checkbox의
 * `size`, ErrorMessage의 `role`, Divider의 `children`). 툴팁이 필요하면 소비자가
 * 자기 래퍼에 붙인다 — 콜아웃 본문이 이미 화면에 보이는 글이라 툴팁을 겹칠 이유가 적다.
 */
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 색 농도. 기본 'subtle' — 페이지에 상시로 놓이는 콜아웃이 기본 용례라 solid는 과하다 */
  variant?: AlertVariant
  /** 색상 계열. 기본 'primary'(= 정보성 알림). 별도의 `info` 스킴은 만들지 않는다 */
  colorScheme?: ColorScheme
  /**
   * 굵은 첫 줄. `<div>`로 렌더한다 — 이 Alert가 소비자 문서에서 몇 번째 레벨인지
   * 알 수 없어 `<h*>`를 고를 수 없다(스펙 §3-4). 제목이 heading이어야 하는 자리라면
   * 소비자가 `children`에 자기 `<Heading>`을 넣는다.
   */
  title?: ReactNode
  /** 선행 아이콘 슬롯. 소비자가 넘긴 노드를 그대로 놓는다 — 이 라이브러리는 아이콘
   *  세트를 배포하지 않으므로 기본 아이콘이 없다 */
  icon?: ReactNode
  /**
   * 라이브 리전 종류. **기본은 미지정이고, 그때는 role을 아예 붙이지 않는다**(스펙 §3-2).
   * `role="alert"`을 기본으로 두면 페이지에 상시로 있는 안내 문구에까지 붙어, 페이지가
   * 열릴 때마다 스크린리더가 읽던 것을 끊고 끼어든다.
   *
   * - `'polite'` → `role="status"`. 저장 완료처럼 급하지 않은 동적 알림
   * - `'assertive'` → `role="alert"`. 제출 실패처럼 즉시 알려야 하는 것
   */
  announce?: 'polite' | 'assertive'
}

/**
 * React가 아무것도 그리지 않는 노드인지 본다. 이런 값을 래퍼에 감싸면 빈 엘리먼트가
 * 남아 루트의 flex `gap`이 그만큼 벌어진다 — 소비자가 흔히 쓰는 `icon={hasIcon && <Icon/>}`
 * 이 false를 넘기는 형태까지 포함해서 걸러낸다.
 */
function isEmptyNode(node: ReactNode): boolean {
  return node == null || node === false || node === true || node === ''
}

/**
 * 닫기 버튼도 `onDismiss`도 없다(스펙 §3-3). 핸들러를 부르려면 Alert가 버튼을 렌더해야
 * 하고 그러면 `onClick`이 생겨 `'use client'`가 붙는데, 그 순간 **닫을 일이 없는 정적
 * 콜아웃까지 전부** 클라이언트 컴포넌트가 된다. 닫기가 필요한 소비자는 자기 클라이언트
 * 컴포넌트에서 Alert를 감싸고 Button을 `children`에 넣는다.
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  {
    variant = 'subtle',
    colorScheme = 'primary',
    title,
    icon,
    announce,
    className,
    children,
    ...rest
  },
  ref,
) {
  const hasIcon = !isEmptyNode(icon)
  const hasTitle = !isEmptyNode(title)
  const hasBody = !isEmptyNode(children)

  return (
    <div
      ref={ref}
      className={cx(styles.alert, className)}
      data-variant={variant}
      data-scheme={colorScheme}
      // announce가 만드는 role은 rest보다 앞에 둔다 — 소비자가 role을 직접 넘기면
      // 그쪽이 이긴다(레이어 3 "네이티브 props 통과" 규약).
      role={announce ? ROLE_BY_ANNOUNCE[announce] : undefined}
      {...rest}
    >
      {hasIcon ? <span className={styles.icon}>{icon}</span> : null}
      {hasTitle || hasBody ? (
        <div className={styles.content}>
          {hasTitle ? <div className={styles.title}>{title}</div> : null}
          {children}
        </div>
      ) : null}
    </div>
  )
})
