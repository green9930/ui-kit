'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
import { cx } from '../../utils/cx'
import type { ColorScheme, Size } from '../../types'
import '../../styles/tokens.css'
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
  /**
   * 유효성 검증 실패 표시. 스킴이 있어도 오류 표시는 스킴과 무관하게 danger 시맨틱
   * 별칭을 읽는다 — colorScheme="success"인 체크박스가 invalid일 때도 빨갛게 보여야
   * 한다.
   *
   * `aria-invalid`가 표준 DOM prop으로 별도로 넘어온 경우 이 값과 함께 최종 invalid
   * 판정에 쓰인다 — Input과 동일한 이유(리뷰 라운드 1 I2). `aria-invalid="grammar"`/
   * `"spelling"`은 danger 표시를 켜지 않는다.
   */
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
    style,
    children,
    checked,
    defaultChecked,
    disabled,
    onChange,
    'aria-invalid': ariaInvalidProp,
    ...rest
  },
  ref,
) {
  const nodeRef = useRef<HTMLInputElement | null>(null)

  // Input.tsx와 동일한 이유·동일한 계산(리뷰 라운드 1 I2/C1 참고).
  const resolvedInvalid = isInvalid || ariaInvalidProp === true || ariaInvalidProp === 'true'
  const resolvedAriaInvalid = ariaInvalidProp !== undefined ? ariaInvalidProp : resolvedInvalid || undefined

  // checked가 넘어오면 제어, 넘어오지 않으면 defaultChecked로 시드한 내부 상태.
  // 렌더 중간에 checked의 유무가 바뀌어도 모드를 다시 판정하지 않는다 — 최초 렌더에서
  // 어느 모드인지 한 번 고정한다(React 공식 문서가 권장하는 관례).
  const isControlled = checked !== undefined
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false)
  const isChecked = isControlled ? Boolean(checked) : internalChecked

  // Radio/Switch와 동일한 이유로 비제어 모드에서는 checked를 아예 넘기지 않는다.
  // 이전엔 여기서도 항상 checked={isChecked}를 넘겼는데, 그러면 input이 항상
  // React-controlled가 되어 체크박스 자체는 그룹 배타성이 없어 클릭이 막히는 일은
  // 없었지만, "비제어"가 배치 안에서 컴포넌트마다 다른 뜻이 되는 건 여전히 문제였다
  // (Radio.tsx의 실측 버그 주석 참고). data-checked 표시는 내부 상태로만 그린다.
  const controlledProps = isControlled ? { checked: isChecked } : { defaultChecked }

  // indeterminate는 DOM 프로퍼티라 대입해도 리액트가 추적하지 않는다. 의존성
  // 배열에 indeterminate만 두면 prop이 안 바뀐 렌더에서는 재실행되지 않는데,
  // 네이티브 체크박스는 클릭 시 브라우저가 .indeterminate를 자동으로 지운다 —
  // 그래서 매 커밋마다(의존성 배열 없이) 다시 대입해 그 자동 초기화를 되돌린다.
  useEffect(() => {
    if (nodeRef.current) nodeRef.current.indeterminate = indeterminate
  })

  // 매 렌더 새 클로저를 ref에 넘기면 React가 콜백을 detach(null)→attach(node)로
  // 재호출한다 — 소비자가 넘긴 콜백 ref가 있으면 매 부모 리렌더마다 그 콜백이
  // 불필요하게 null/node로 churn한다(Task 0이 Slot에서 고친 것과 같은 종류의
  // 문제). ref와 forwardedRef가 바뀌지 않는 한 같은 콜백을 재사용한다.
  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      nodeRef.current = node
      assignRef(ref, node)
    },
    [ref],
  )

  return (
    // scheme 색 변수(--uikit-scheme-*)는 CSS 커스텀 프로퍼티라 자손에게만 내려간다.
    // .input(숨김)과 .face(시각)는 형제라 data-scheme을 .input에 두면 .face가 못
    // 물려받는다. 그래서 스킴·크기 data-*는 둘의 공통 조상인 이 label에 둔다.
    // checked/indeterminate는 더 이상 여기서 CSS가 소비하지 않는다(아래 face 주석
    // 참고) — data-checked/data-indeterminate는 소비자를 위한 best-effort 훅으로만
    // 남긴다.
    <label
      className={cx(styles.root, className)}
      // style은 className과 반드시 같은 엘리먼트에 붙어야 한다. rest에 섞어 네이티브
      // input으로 보내면 그 input이 clip된 1x1 오프스크린 요소라 <Checkbox
      // style={{ marginBottom: 12 }} />가 아무 경고 없이 통째로 무시된다.
      style={style}
      data-size={size}
      data-scheme={colorScheme}
      data-checked={isChecked || undefined}
      data-indeterminate={indeterminate || undefined}
      data-invalid={resolvedInvalid || undefined}
      data-disabled={disabled || undefined}
      data-label-placement={labelPlacement}
    >
      <input
        ref={setRefs}
        type="checkbox"
        className={styles.input}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : undefined}
        aria-invalid={resolvedAriaInvalid}
        onChange={(event) => {
          if (!isControlled) setInternalChecked(event.target.checked)
          onChange?.(event)
        }}
        {...controlledProps}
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
