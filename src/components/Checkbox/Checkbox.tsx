import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import styles from './Checkbox.module.css'

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /** 색상 계열. 기본 'primary' */
  colorScheme?: ColorScheme
  /**
   * DOM 속성이 아니라 프로퍼티다. JSX로는 설정할 수 없어 ref 이펙트로 매 렌더 후
   * 네이티브 input에 직접 대입한다. `aria-checked="mixed"`도 우리가 직접 넣어야
   * 한다 — 브라우저가 `.indeterminate`를 접근성 트리에 자동으로 노출해주는 것과
   * 별개로 명시하는 편이 스크린리더 조합 전반에서 더 신뢰할 수 있다.
   */
  indeterminate?: boolean
  /** 유효성 검증 실패 표시. 스킴이 있어도 오류 표시는 스킴과 무관하게 danger 시맨틱
   *  별칭을 읽는다 — colorScheme="success"인 체크박스가 invalid일 때도 빨갛게 보여야
   *  한다 */
  isInvalid?: boolean
  /** 라벨(children)을 입력 앞/뒤 어디에 둘지. 기본 'end' */
  labelPlacement?: 'start' | 'end'
  /** 체크박스 옆에 붙는 라벨 텍스트 */
  children?: ReactNode
}

function assignRef<T>(ref: Ref<T> | null | undefined, node: T | null): void {
  if (typeof ref === 'function') {
    ref(node)
  } else if (ref) {
    ;(ref as { current: T | null }).current = node
  }
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    size = 'md',
    colorScheme = 'primary',
    indeterminate = false,
    isInvalid = false,
    labelPlacement = 'end',
    className,
    children,
    checked,
    defaultChecked,
    disabled,
    onChange,
    ...rest
  },
  ref,
) {
  const nodeRef = useRef<HTMLInputElement | null>(null)

  // checked가 넘어오면 제어, 넘어오지 않으면 defaultChecked로 시드한 내부 상태.
  // 렌더 중간에 checked의 유무가 바뀌어도 모드를 다시 판정하지 않는다 — 최초 렌더에서
  // 어느 모드인지 한 번 고정한다(React 공식 문서가 권장하는 관례).
  const isControlled = checked !== undefined
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false)
  const isChecked = isControlled ? Boolean(checked) : internalChecked

  useEffect(() => {
    if (nodeRef.current) nodeRef.current.indeterminate = indeterminate
  }, [indeterminate])

  return (
    // scheme 색 변수(--uikit-scheme-*)는 CSS 커스텀 프로퍼티라 자손에게만 내려간다.
    // .input(숨김)과 .face(시각)는 형제라 data-scheme을 .input에 두면 .face가 못
    // 물려받는다. 그래서 스킴·크기·상태 data-*는 둘의 공통 조상인 이 label에 둔다.
    // :focus-visible만 예외다 — 그건 가상 클래스라 data-*로 옮길 수 없어 형제
    // 선택자(`.input:focus-visible + .face`)를 그대로 쓴다.
    <label
      className={cx(styles.root, className)}
      data-size={size}
      data-scheme={colorScheme}
      data-checked={isChecked || undefined}
      data-indeterminate={indeterminate || undefined}
      data-invalid={isInvalid || undefined}
      data-disabled={disabled || undefined}
      data-label-placement={labelPlacement}
    >
      <input
        ref={(node) => {
          nodeRef.current = node
          assignRef(ref, node)
        }}
        type="checkbox"
        className={styles.input}
        checked={isChecked}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : undefined}
        aria-invalid={isInvalid || undefined}
        onChange={(event) => {
          if (!isControlled) setInternalChecked(event.target.checked)
          onChange?.(event)
        }}
        {...rest}
      />
      <span className={styles.face} aria-hidden="true">
        <svg className={styles.check} viewBox="0 0 16 16" fill="none">
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className={styles.dash} />
      </span>
      {children != null ? <span className={styles.label}>{children}</span> : null}
    </label>
  )
})
