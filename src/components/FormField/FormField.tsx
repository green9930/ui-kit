import {
  Fragment,
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cx } from '../../utils/cx'
import { Label } from '../Label'
import { HelperText } from '../HelperText'
import { ErrorMessage } from '../ErrorMessage'
import type { Size } from '../../types'
import '../../styles/tokens.css'
import styles from './FormField.module.css'

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * 라벨 내용. 넘기지 않으면 라벨 자체를 렌더하지 않는다 — "라벨 없음"과 "시각적으로만
   * 숨김"(hideLabel)은 접근성상 다른 상태라 이 prop의 부재로만 "없음"을 표현하고,
   * hideLabel과 하나의 boolean으로 합치지 않는다.
   */
  label?: ReactNode
  /**
   * 라벨을 시각적으로만 숨긴다. `display:none`/`visibility:hidden`을 쓰지 않으므로
   * 접근성 트리에는 그대로 남아 스크린리더는 여전히 컨트롤의 이름을 읽는다. 기본 false.
   */
  hideLabel?: boolean
  /** 도움말. `errorMessage`가 있으면 렌더되지 않는다 — 이유는 errorMessage 문서 참고 */
  helperText?: ReactNode
  /**
   * 에러 메시지. 있으면 `helperText`를 대신 렌더한다. 둘 다 `aria-describedby`에
   * 넣으면 스크린리더가 도움말과 에러를 연달아 읽어 지금 상황(에러)이 흐려지기
   * 때문이다. 존재 자체가 컨트롤을 invalid로 만든다 — `isInvalid`를 따로 넘기지
   * 않아도 `aria-invalid`가 참이 된다.
   */
  errorMessage?: ReactNode
  /** 라벨에 필수 표식(*)을 덧붙이고 컨트롤에 `required`를 주입한다. 기본 false */
  isRequired?: boolean
  /**
   * 컨트롤에 `aria-invalid`로 전파된다. `errorMessage`가 있으면 이 값과 무관하게
   * 참으로 취급된다(`isInvalid || errorMessage != null`). 기본 false.
   */
  isInvalid?: boolean
  /**
   * 라벨의 크기 단계. 컨트롤에는 전파하지 않는다 — 컨트롤 자체의 크기는 컨트롤이
   * 스스로의 `size` prop으로 결정할 몫이라, FormField가 대신 정하지 않는다. 기본 'md'.
   */
  size?: Size
  /**
   * 폼 컨트롤 하나(Input, Textarea 등 `id`/`aria-*`/`required`를 받는 엘리먼트).
   * 여러 개, 문자열/숫자 같은 비엘리먼트, Fragment, null/undefined는 배선
   * (`id`/`aria-describedby`/`aria-invalid`/`required` 주입)이 적용되지 않는다 —
   * 그래도 조용히 삼키지 않고 주어진 그대로 렌더하며 `console.error`로 알린다.
   */
  children: ReactElement
}

type AnyProps = Record<string, unknown>

/**
 * `isValidElement`는 Fragment도 참으로 돌려준다(Fragment도 엘리먼트이므로). 그
 * 상태로 `cloneElement`에 `id`/`aria-*` 같은 DOM prop을 얹으면 React가 자기
 * 경고("Fragment는 key와 children만 받는다")를 내는데, 그 경고는 FormField 배선이
 * 왜 실패했는지 설명하지 못해 원인 파악이 어려워진다 — Fragment는 여기서 직접
 * 걸러내 FormField 자신의 명확한 메시지로 대체한다.
 */
function isSingleControlElement(node: ReactNode): node is ReactElement<AnyProps> {
  return isValidElement(node) && node.type !== Fragment
}

/**
 * Checkbox/Radio/Switch는 라벨을 `children`으로 품는다(클릭 영역의 일부라서다).
 * Input/Textarea의 라벨은 위에 놓이는 별개 블록이라 그 배선(Label의 htmlFor,
 * HelperText/ErrorMessage의 aria-describedby)을 소비자가 손으로 연결해야 했다 —
 * FormField가 `useId()` 기준 id들을 만들어 `cloneElement`로 한 번에 내려보낸다.
 *
 * 의존 방향: FormField는 Label/HelperText/ErrorMessage를 import한다(Tier 3 → Tier 1,
 * 허용된 방향). 반대 방향(Tier 1이 FormField의 context를 읽는 구조)은 Tier 1이
 * Tier 3에 의존하게 되므로 만들지 않는다 — 그래서 상태 전달은 context가 아니라
 * cloneElement로 자식에게 직접 내려보낸다.
 */
export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(function FormField(
  {
    label,
    hideLabel = false,
    helperText,
    errorMessage,
    isRequired = false,
    isInvalid = false,
    size = 'md',
    className,
    children,
    ...rest
  },
  ref,
) {
  const baseId = useId()
  const controlIdFallback = `${baseId}-control`
  const helperId = `${baseId}-helper`
  const errorId = `${baseId}-error`

  // errorMessage가 있으면 helperText는 렌더하지 않는다 — 둘 다 aria-describedby에
  // 넣으면 스크린리더가 도움말과 에러를 연달아 읽어 지금 상태를 흐린다.
  const showError = errorMessage != null
  const showHelper = !showError && helperText != null
  const computedInvalid = isInvalid || showError
  const describedById = showError ? errorId : showHelper ? helperId : undefined

  const validChild = isSingleControlElement(children) ? children : null

  if (!validChild) {
    // 브리프 Step 5: "조용히 삼키지 않는다." 여러 개/텍스트/Fragment/null은 그대로
    // 렌더는 하되(swallow 금지) 배선(id/aria-describedby/aria-invalid/required)이
    // 적용되지 않았다는 사실을 개발자가 알 수 있게 콘솔로 알린다.
    console.error(
      '[FormField] children은 컨트롤 엘리먼트 하나여야 id/aria-describedby/' +
        'aria-invalid/required 배선이 연결된다. 지금 값은 배선 없이 그대로 렌더된다.',
    )
  }

  let control: ReactNode = children
  let controlId: string | undefined

  if (validChild) {
    const childProps = validChild.props
    const injected: AnyProps = {}

    // 소비자가 직접 넘긴 값이 이긴다 — 주입은 빈 자리를 채우는 것이지 덮어쓰는 게
    // 아니다. `!== undefined`로 판정하는 이유: `<Input aria-invalid={false} />`처럼
    // 명시적으로 값을 고른 경우와 "안 넘김"을 구분해야 한다(false도 "빈 자리"가 아니다).
    controlId = (childProps.id as string | undefined) ?? controlIdFallback
    if (childProps.id === undefined) injected.id = controlIdFallback
    if (childProps.required === undefined) injected.required = isRequired
    if (childProps['aria-invalid'] === undefined) {
      injected['aria-invalid'] = computedInvalid || undefined
    }

    // aria-describedby만 예외로 공백 병합한다 — IDREF 목록은 원래 여러 개를 담는
    // 자리라, 덮어쓰면 소비자가 이미 붙여둔 설명이 사라진다.
    if (describedById) {
      const consumerDescribedBy = childProps['aria-describedby'] as string | undefined
      injected['aria-describedby'] = consumerDescribedBy
        ? `${describedById} ${consumerDescribedBy}`
        : describedById
    }

    control = cloneElement(validChild, injected as AnyProps)
  }

  return (
    <div ref={ref} className={cx(styles.formField, className)} {...rest}>
      {label != null ? (
        <Label
          htmlFor={controlId}
          size={size}
          isRequired={isRequired}
          className={hideLabel ? styles.hiddenLabel : undefined}
        >
          {label}
        </Label>
      ) : null}
      {control}
      {showError ? (
        <ErrorMessage id={errorId}>{errorMessage}</ErrorMessage>
      ) : showHelper ? (
        <HelperText id={helperId}>{helperText}</HelperText>
      ) : null}
    </div>
  )
})
