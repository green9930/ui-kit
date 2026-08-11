'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import {
  forwardRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cx } from '../../utils/cx'
import { Label } from '../Label'
import { HelperText } from '../HelperText'
import { ErrorMessage } from '../ErrorMessage'
import { useFieldWiring, type FieldControlProps } from './useFieldWiring'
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
   * 라벨을 흐리게 하고(`data-disabled`) 컨트롤에 `disabled`를 주입한다. 기본 false.
   *
   * Label은 htmlFor로 외부 컨트롤을 가리킬 뿐 감싸지 않아 그 상태를 스스로 알
   * 방법이 없어서, 처음부터 "소비자 또는 나중의 FormField가 얹어준다"는 전제로
   * `data-disabled` 훅만 열어 두고 있었다(Label.tsx 주석). FormField가 그
   * "나중의 FormField"다 — 이게 없으면 `<FormField label="이메일"><Input isDisabled /></FormField>`가
   * 흐려진 컨트롤 옆에 멀쩡한 대비의 라벨을 그린다(최종 리뷰 I4).
   */
  isDisabled?: boolean
  /**
   * 라벨의 크기 단계. 컨트롤에는 전파하지 않는다 — 컨트롤 자체의 크기는 컨트롤이
   * 스스로의 `size` prop으로 결정할 몫이라, FormField가 대신 정하지 않는다. 기본 'md'.
   */
  size?: Size
  /**
   * 폼 컨트롤 하나(Input, Textarea 등 `id`/`aria-*`/`required`/`disabled`를 받는
   * 엘리먼트). 여러 개, 문자열/숫자 같은 비엘리먼트, Fragment, null/undefined는 배선이
   * 적용되지 않는다 — 그래도 조용히 삼키지 않고 주어진 그대로 렌더하며(개발 모드에서)
   * `console.error`로 알린다. `{items.map(...)}`처럼 결과적으로 원소가 하나뿐인
   * 배열은 "여러 개"로 취급하지 않고 그 하나를 컨트롤로 본다.
   *
   * `ReactElement<FieldControlProps>`로 좁혀 두지만 이것이 자식을 걸러주지는
   * **않는다** — JSX 표현식의 타입은 React 타입 정의상 `ReactElement<any, any>`라
   * `<Divider />`도 그대로 통과한다. 주입하는 쪽 객체를 검사받게 하는 것이 이 타입의
   * 실제 효용이고, 계약 위반은 개발 모드 런타임 검사가 잡는다(useFieldWiring 참고).
   *
   * Checkbox/Radio/Switch는 여기 맞는 대상이 아니다 — 이들은 라벨을 자기
   * `children`으로 이미 품고 있어(클릭 영역의 일부라서다), FormField가 `label`로
   * 또 하나의 `<label htmlFor>`를 씌우면 두 라벨이 겹쳐 접근 가능한 이름이
   * "약관 동의합니다"처럼 이어져버린다. FormField는 라벨이 컨트롤과 분리된 별개
   * 블록인 Input/Textarea/Select류를 위한 것이다.
   */
  children: ReactElement<FieldControlProps>
}

/**
 * Checkbox/Radio/Switch는 라벨을 `children`으로 품는다(클릭 영역의 일부라서다).
 * Input/Textarea의 라벨은 위에 놓이는 별개 블록이라 그 배선(Label의 htmlFor,
 * HelperText/ErrorMessage의 aria-describedby)을 소비자가 손으로 연결해야 했다 —
 * FormField가 `useId()` 기준 id들을 만들어 `cloneElement`로 한 번에 내려보낸다.
 * 그 배선 자체는 `useFieldWiring`에 있다 — 이 컴포넌트는 무엇을 보여줄지(라벨 /
 * 도움말 / 에러)만 정하고, 어떻게 이어붙일지는 훅이 안다.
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
    isDisabled = false,
    size = 'md',
    className,
    children,
    ...rest
  },
  ref,
) {
  // errorMessage가 있으면 helperText는 렌더하지 않는다 — 둘 다 aria-describedby에
  // 넣으면 스크린리더가 도움말과 에러를 연달아 읽어 지금 상태를 흐린다.
  const showError = errorMessage != null
  const showHelper = !showError && helperText != null

  const { controlId, helperId, errorId, control } = useFieldWiring({
    children,
    isRequired,
    // errorMessage의 존재 자체가 invalid를 뜻한다 — 컨트롤에 내려가는 값은 이 합이다.
    isInvalid: isInvalid || showError,
    isDisabled,
    showError,
    showHelper,
  })

  return (
    <div ref={ref} className={cx(styles.formField, className)} {...rest}>
      {label != null ? (
        <Label
          htmlFor={controlId}
          size={size}
          isRequired={isRequired}
          // false를 그대로 넘기면 React가 data-disabled="false"를 그리고 CSS의
          // [data-disabled]는 값이 아니라 존재로 매칭하므로 흐려진 채로 남는다 —
          // 저장소 전체가 쓰는 `값 || undefined` 관례로 키 자체를 없앤다.
          data-disabled={isDisabled || undefined}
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
