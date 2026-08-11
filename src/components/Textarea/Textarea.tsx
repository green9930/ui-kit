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
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react'
import { cx } from '../../utils/cx'
import type { Size } from '../../types'
import '../../styles/tokens.css'
import styles from './Textarea.module.css'

/** Input과 같은 축. 컴포넌트끼리 import하지 않는다는 규약 때문에 별도로 선언한다 */
export type TextareaVariant = 'outline' | 'filled'

/** CSS `resize` 속성 그대로. `both`는 네이티브 기본값과 이름이 같아 헷갈리지 않게 유지한다 */
export type TextareaResize = 'none' | 'vertical' | 'both'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 시각적 강조 단계. 기본 'outline' */
  variant?: TextareaVariant
  /** height 기준 크기 단계. 기본 'md' */
  size?: Size
  /**
   * 유효성 검증 실패 표시. 스킴이 없으므로 danger 시맨틱 별칭을 직접 읽는다.
   *
   * `aria-invalid`가 표준 DOM prop으로 별도로 넘어온 경우(FormField, react-hook-form
   * 같은 폼 라이브러리가 얹는다) 이 값과 함께 최종 invalid 판정에 쓰인다 — Input과
   * 동일한 이유(리뷰 라운드 1 I2). `aria-invalid="grammar"`/`"spelling"`은 danger
   * 표시를 켜지 않는다 — Textarea.tsx의 `resolvedInvalid` 계산 참고.
   */
  isInvalid?: boolean
  /**
   * 네이티브 `disabled`의 별칭. isInvalid와 이름 축을 맞추려고 둘 다 받는다 —
   * 네이티브를 Omit하지 않는 이유는 스펙 §4-2에 있다: 같은 폼에 놓이는
   * Checkbox/Radio/Switch/Button은 네이티브 `disabled`를 쓰고,
   * `<Textarea {...fieldProps} />`처럼 react-hook-form·Formik의 필드 props를 펼치면
   * `disabled`가 그대로 넘어온다.
   *
   * 우선순위: `isDisabled ?? disabled`. 둘 다 넘어오면 명시적으로 이 라이브러리의
   * 이름을 고른 쪽(isDisabled)이 이긴다. `isDisabled={false} disabled`는 활성이다.
   */
  isDisabled?: boolean
  /** 네이티브 `readOnly`의 별칭. 우선순위는 `isReadOnly ?? readOnly`로 isDisabled와 같다 */
  isReadOnly?: boolean
  /** 입력 앞에 놓는 아이콘/텍스트 */
  startSlot?: ReactNode
  /** 입력 뒤에 놓는 아이콘/버튼 */
  endSlot?: ReactNode
  /** 부모 폭을 가득 채운다 */
  fullWidth?: boolean
  /**
   * 사용자의 드래그 리사이즈 허용 여부. `autoResize`가 켜지면 이 값과 무관하게
   * 항상 `none`으로 강제한다 — 아래 `autoResize` 주석 참고
   */
  resize?: TextareaResize
  /**
   * 내용에 맞춰 높이를 자동으로 늘린다.
   *
   * `rows`와의 관계: `rows`는 여전히 네이티브 속성으로 그대로 전달한다. 브라우저가
   * rows로 렌더링한 콘텐츠 상자가 `scrollHeight`의 하한이 되므로, autoResize가
   * 계산한 높이는 자연히 rows가 만드는 최소 줄 수 아래로 내려가지 않는다 — 두 값을
   * 우리가 직접 조율할 필요가 없다.
   *
   * `resize`와의 관계: 사용자가 드래그로 높이를 바꾸면 그 값이 고정되어, 다음 입력에
   * autoResize가 다시 `scrollHeight`로 되돌리는 순간 사용자의 드래그가 무시된 것처럼
   * 보인다(두 메커니즘이 같은 height를 놓고 싸운다). 그래서 autoResize가 켜지면
   * `resize`를 항상 `none`으로 강제해 애초에 드래그 핸들 자체를 없앤다.
   */
  autoResize?: boolean
}

function assignRef<T>(ref: Ref<T> | null | undefined, node: T | null): void {
  if (typeof ref === 'function') {
    ref(node)
  } else if (ref) {
    ;(ref as { current: T | null }).current = node
  }
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    variant = 'outline',
    size = 'md',
    isInvalid = false,
    isDisabled,
    isReadOnly,
    disabled,
    readOnly,
    startSlot,
    endSlot,
    fullWidth = false,
    resize = 'vertical',
    autoResize = false,
    className,
    style,
    rows,
    onInput,
    value,
    defaultValue,
    'aria-invalid': ariaInvalidProp,
    ...rest
  },
  ref,
) {
  const nodeRef = useRef<HTMLTextAreaElement | null>(null)

  // scrollHeight를 다시 재는 표준 트릭: height를 auto로 되돌려 먼저 줄어들 수 있게
  // 만든 다음 scrollHeight를 읽어야 한다. 그러지 않으면 내용이 줄었을 때 이전 높이가
  // scrollHeight 계산에 그대로 반영되어 줄어들지 않는다.
  const adjustHeight = useCallback(() => {
    const node = nodeRef.current
    if (!node || !autoResize) return
    node.style.height = 'auto'
    node.style.height = `${node.scrollHeight}px`
  }, [autoResize])

  // 리렌더로 값이 바뀌는 제어 컴포넌트 경로. onInput은 비제어 타이핑(네이티브 이벤트)
  // 경로를 잡아 두 경로 모두 커버한다.
  useEffect(() => {
    adjustHeight()
  }, [adjustHeight, value, defaultValue])

  // autoResize가 꺼지면 이전에 JS가 박아둔 인라인 height를 지운다 — 안 지우면
  // CSS(rows/resize)가 다시 통제권을 가져야 할 상황에도 마지막으로 계산된 px
  // 값이 인라인 스타일로 남아 우선한다.
  useEffect(() => {
    if (!autoResize && nodeRef.current) {
      nodeRef.current.style.height = ''
    }
  }, [autoResize])

  // 매 렌더 새 클로저를 ref에 넘기면 React가 콜백을 detach(null)→attach(node)로
  // 재호출한다 — 소비자가 cleanup을 반환하는 콜백 ref를 넘겼다면 부모가 리렌더될
  // 때마다 그 cleanup/setup이 불필요하게 다시 돈다(Task 0이 Slot에서 고친 것과
  // 같은 종류의 회귀). ref가 바뀌지 않는 한 같은 콜백을 재사용한다.
  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      nodeRef.current = node
      assignRef(ref, node)
    },
    [ref],
  )

  const resolvedResize = autoResize ? 'none' : resize
  // 별칭이 네이티브를 이긴다 — 자세한 근거는 TextareaProps의 isDisabled JSDoc 참고.
  const resolvedDisabled = isDisabled ?? disabled ?? false
  const resolvedReadOnly = isReadOnly ?? readOnly ?? false

  // Input.tsx와 동일한 이유·동일한 계산(리뷰 라운드 1 I2/C1 참고).
  const resolvedInvalid = isInvalid || ariaInvalidProp === true || ariaInvalidProp === 'true'
  const resolvedAriaInvalid = ariaInvalidProp !== undefined ? ariaInvalidProp : resolvedInvalid || undefined

  return (
    <span
      className={cx(styles.group, className)}
      // Input과 같은 이유로 style을 className과 같은 wrapper에 붙인다. 특히 여기서는
      // rest로 흘려보내면 autoResize가 인라인으로 쓰는 height와 소비자의 style이 같은
      // 엘리먼트에서 충돌한다.
      style={style}
      data-size={size}
      data-variant={variant}
      data-invalid={resolvedInvalid || undefined}
      data-disabled={resolvedDisabled || undefined}
      data-read-only={resolvedReadOnly || undefined}
      data-full-width={fullWidth || undefined}
    >
      {startSlot ? (
        <span className={styles.slot} data-slot="start">
          {startSlot}
        </span>
      ) : null}
      <textarea
        ref={setRefs}
        className={styles.textarea}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        disabled={resolvedDisabled}
        readOnly={resolvedReadOnly}
        aria-invalid={resolvedAriaInvalid}
        data-resize={resolvedResize}
        onInput={(event) => {
          adjustHeight()
          onInput?.(event)
        }}
        {...rest}
      />
      {endSlot ? (
        <span className={styles.slot} data-slot="end">
          {endSlot}
        </span>
      ) : null}
    </span>
  )
})
