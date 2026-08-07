import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../../utils/cx'
import '../../styles/tokens.css'
import styles from './ErrorMessage.module.css'

export type ErrorMessageProps = Omit<HTMLAttributes<HTMLParagraphElement>, 'role'>

/**
 * `role="alert"`는 §4-2 표에 "고정"으로 못 박혀 있다 — 소비자가 다른 role로
 * 덮어쓸 여지를 아예 타입에서 없애려고 `role`을 Omit해 props에서 뺐다. colorScheme이
 * 없으므로(스펙 §2) danger 스킴 슬롯(`--uikit-scheme-*`)이 아니라 danger 시맨틱
 * 별칭(`--uikit-color-danger-*`)을 직접 읽는다 — Global Constraints가 막는 건 팔레트
 * 원시 변수 직접 참조이고, 시맨틱 별칭은 이런 "스킴 없이 의미 색이 필요한" 경우를
 * 위해 만들어졌다.
 */
export const ErrorMessage = forwardRef<HTMLParagraphElement, ErrorMessageProps>(
  function ErrorMessage({ className, children, ...rest }, ref) {
    // role은 항상 rest보다 뒤에 둔다 — 타입에서는 Omit으로 막았지만, TS를 우회해
    // role을 넘기는 호출(JS 소비자, `as any`)까지 걸러내려면 스프레드 순서로도
    // 한 번 더 못박아야 한다.
    return (
      <p ref={ref} className={cx(styles.errorMessage, className)} {...rest} role="alert">
        {children}
      </p>
    )
  },
)
