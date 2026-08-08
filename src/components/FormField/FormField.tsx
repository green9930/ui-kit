import {
  Children,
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
   * 그래도 조용히 삼키지 않고 주어진 그대로 렌더하며(개발 모드에서) `console.error`로
   * 알린다. `{items.map(...)}`처럼 결과적으로 원소가 하나뿐인 배열은 "여러 개"로
   * 취급하지 않고 그 하나를 컨트롤로 본다.
   *
   * Checkbox/Radio/Switch는 여기 맞는 대상이 아니다 — 이들은 라벨을 자기
   * `children`으로 이미 품고 있어(클릭 영역의 일부라서다), FormField가 `label`로
   * 또 하나의 `<label htmlFor>`를 씌우면 두 라벨이 겹쳐 접근 가능한 이름이
   * "약관 동의합니다"처럼 이어져버린다. FormField는 라벨이 컨트롤과 분리된 별개
   * 블록인 Input/Textarea/Select류를 위한 것이다.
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
 * 단순 `isValidElement`만으로는 `{items.map(...)}`가 우연히 원소 하나짜리 배열을
 * 만드는 흔한 패턴을 잡지 못한다(배열 자체는 valid element가 아니므로). 그렇다고
 * 배열 안을 재귀적으로 파고들어 Fragment를 펼치면 안 된다 — 최상위에서 Fragment
 * 하나를 직접 넘긴 경우(리뷰에서 이미 다룬 케이스)는 여전히 무효로 남아야 한다.
 * `Children.count`/`Children.toArray`는 최상위 항목만 세고 Fragment 내부까지
 * 펼치지 않으므로 그 구분을 그대로 지켜준다.
 */
function extractSingleControlElement(node: ReactNode): ReactElement<AnyProps> | null {
  if (isSingleControlElement(node)) return node
  if (Children.count(node) !== 1) return null
  const [onlyChild] = Children.toArray(node)
  return isSingleControlElement(onlyChild) ? onlyChild : null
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

  const validChild = extractSingleControlElement(children)

  if (!validChild) {
    // 브리프 Step 5: "조용히 삼키지 않는다." 여러 개/텍스트/Fragment/null은 그대로
    // 렌더는 하되(swallow 금지) 배선(id/aria-describedby/aria-invalid/required)이
    // 적용되지 않았다는 사실을 개발자가 알 수 있게 콘솔로 알린다.
    //
    // NODE_ENV 게이팅(리뷰 라운드 1 I3): 이 저장소의 첫 console.* 호출이라 스스로
    // 관례를 정하는 셈이다. React 자신의 dev 경고 전부가 __DEV__로 걸려 프로덕션
    // 빌드에서 제거되는 것과 같은 이유 — 게이팅하지 않으면 목록 안에서 잘못 쓰인
    // FormField 하나가 렌더마다(리스트 행마다, StrictMode에서는 두 배로, SSR
    // 서버 로그에도) 콘솔 줄을 계속 찍어 Sentry breadcrumb까지 오염시킨다.
    //
    // `typeof process !== 'undefined'` 가드(리뷰 라운드 2 N1): Vite 라이브러리
    // 모드는 `process.env.NODE_ENV`를 치환해주지 않는다 — 이 참조가 소비자의
    // 번들에 그대로 실려 나가는데, `process` 전역이 없는 브라우저 타겟(예: 순수
    // esbuild/Rollup 산출물)에서는 `ReferenceError: process is not defined`가
    // 던져진다. 게이트가 오탐 경로(children 오용)에서만 평가되므로, 이 가드 없이는
    // "경고만 하고 죽지 않는다"는 원래 결정과 반대로 그 경로에서 소비자 트리가
    // 통째로 죽는다. `process.env.NODE_ENV`를 그대로 남겨두는 것 자체는 업계
    // 관례이므로(대부분의 번들러가 define으로 치환해준다), `typeof` 가드만
    // 추가하면 충분하다.
    if (typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
      console.error(
        '[FormField] children은 컨트롤 엘리먼트 하나여야 id/aria-describedby/' +
          'aria-invalid/required 배선이 연결된다. 지금 값은 배선 없이 그대로 렌더된다.',
      )
    }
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

    // 리뷰 라운드 1 C1: 값이 없을 때도 `injected[k] = v || undefined`로 키 자체를
    // 만들면 안 된다. `cloneElement`는 `for (propName in config)`로 순회하므로
    // 값이 undefined인 키도 그대로 옮겨지고, Input/Textarea/Checkbox/Radio는 전부
    // 자기 `aria-invalid={isInvalid || undefined}`를 `{...rest}` *앞에* 둔다 —
    // 그 뒤에 오는 rest의 `aria-invalid: undefined` 키가 컨트롤 자신이 이미 계산해둔
    // 값을 지워버린다. "빈 자리를 채운다"가 실제로는 "있던 값을 지운다"가 됐던
    // 지점이라, 값이 있을 때만 키를 만드는 쪽으로 고친다.
    if (childProps.required === undefined && isRequired) injected.required = true
    if (childProps['aria-invalid'] === undefined && computedInvalid) {
      injected['aria-invalid'] = true
    }

    // aria-describedby만 예외로 공백 병합한다 — IDREF 목록은 원래 여러 개를 담는
    // 자리라, 덮어쓰면 소비자가 이미 붙여둔 설명이 사라진다. 병합 순서는 FormField
    // 자신의 id를 먼저 두고 소비자의 id를 뒤에 잇는다 — aria-describedby는 참조
    // 순서대로 스크린리더가 읽으므로, 지금 상태(helper/error)를 설명하는 값이 먼저
    // 읽혀야 그게 "지금 이 필드의 주된 설명"이라는 우선순위가 그대로 전달된다.
    // React Aria의 useField가 쓰는 것과 같은 순서라 다음 Tier 3 컴포넌트도 이
    // 관례를 그대로 따르면 된다.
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
