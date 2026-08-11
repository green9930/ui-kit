'use client'

// useEffect를 쓴다. useCallback/useMemo/useId/use는 react-server 빌드에 있지만
// useRef/useState/useEffect는 없다(실측 확인) — 그래서 이 파일은 forwardRef 여부와
// 무관하게 그 자체로 실제 트리거다. FormField에서만 쓰이지만 별도 모듈이라
// FormField의 'use client'만으로는 이 파일을 직접 import하는 경로(예: 테스트)를
// 보장하지 않는다.

import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  type AriaAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'

/*
 * `process`(개발 모드 게이트, 아래 isDevMode) 참조가 vite-plugin-dts의 타입 검사에서
 * "TS2591: Cannot find name 'process'"로 잡힌다 — 원인은 확장자가 아니라
 * vite-plugin-dts가 root tsconfig(`@types/node`를 보는)와 별개로 자기 TypeScript
 * 프로그램을 구성해 `@types/node`를 해석하지 못하는 것이다(clean cache에서 .ts/.tsx
 * 양쪽 다 동일하게 재현됨, 실측 확인). 그래서 확장자를 바꾸는 대신 아래에 모듈
 * 스코프 선언을 둔다 — 이 파일 밖으로는 전혀 새지 않으므로 emit되는 .d.ts에
 * Node 의존을 심지 않는다.
 */
declare const process: { env: { NODE_ENV?: string } }

/**
 * FormField가 자식 컨트롤에 내려보내는 props의 계약. 지금까지는 이 자리에
 * `Record<string, unknown>`과 `as` 캐스트가 있어서, 주입하는 쪽에서 키 이름을
 * 틀리거나(`requiredd`) 엉뚱한 타입을 넣어도 아무도 잡아주지 않았다 — 자식 쪽
 * 검사는 어차피 불가능하지만(아래 참고) 최소한 **주입하는 객체 자신**은 검사받게
 * 한다.
 *
 * 자식이 이 계약을 만족하는지를 타입으로 강제할 수는 없다. JSX 표현식의 타입은
 * React 타입 정의상 `JSX.Element = ReactElement<any, any>`라서, `children`을
 * `ReactElement<FieldControlProps>`로 좁혀도 `<Divider />`를 포함한 모든
 * 엘리먼트가 그대로 통과한다. 그래서 계약 검증은 런타임으로 내려간다 —
 * useFieldWiring의 개발 모드 검사(아래)가 그 몫이다.
 */
export interface FieldControlProps {
  id?: string
  required?: boolean
  disabled?: boolean
  'aria-invalid'?: AriaAttributes['aria-invalid']
  'aria-describedby'?: string
}

/** 실제로 주입되는 부분집합. 값이 있는 키만 만든다(아래 "빈 자리만 채운다" 참고). */
type InjectedControlProps = Partial<FieldControlProps>

export interface FieldWiringOptions {
  /** 배선 대상 자식. 컨트롤 엘리먼트 하나가 아니면 배선 없이 그대로 렌더된다 */
  children: ReactNode
  isRequired: boolean
  isInvalid: boolean
  isDisabled: boolean
  /** 지금 화면에 에러 메시지가 렌더되는가 — aria-describedby 대상이 갈린다 */
  showError: boolean
  /** 지금 화면에 도움말이 렌더되는가 */
  showHelper: boolean
}

export interface FieldWiring {
  /** Label의 htmlFor가 가리켜야 하는 값. 배선이 불가능하면 undefined */
  controlId: string | undefined
  helperId: string
  errorId: string
  /** 배선이 주입된 자식(또는 배선 없이 그대로인 원본) */
  control: ReactNode
}

/**
 * `isValidElement`는 Fragment도 참으로 돌려준다(Fragment도 엘리먼트이므로). 그
 * 상태로 `cloneElement`에 `id`/`aria-*` 같은 DOM prop을 얹으면 React가 자기
 * 경고("Fragment는 key와 children만 받는다")를 내는데, 그 경고는 FormField 배선이
 * 왜 실패했는지 설명하지 못해 원인 파악이 어려워진다 — Fragment는 여기서 직접
 * 걸러내 FormField 자신의 명확한 메시지로 대체한다.
 */
function isSingleControlElement(node: ReactNode): node is ReactElement<FieldControlProps> {
  return isValidElement<FieldControlProps>(node) && node.type !== Fragment
}

/**
 * 단순 `isValidElement`만으로는 `{items.map(...)}`가 우연히 원소 하나짜리 배열을
 * 만드는 흔한 패턴을 잡지 못한다(배열 자체는 valid element가 아니므로). 그렇다고
 * 배열 안을 재귀적으로 파고들어 Fragment를 펼치면 안 된다 — 최상위에서 Fragment
 * 하나를 직접 넘긴 경우(리뷰에서 이미 다룬 케이스)는 여전히 무효로 남아야 한다.
 * `Children.count`/`Children.toArray`는 최상위 항목만 세고 Fragment 내부까지
 * 펼치지 않으므로 그 구분을 그대로 지켜준다.
 */
export function extractSingleControlElement(
  node: ReactNode,
): ReactElement<FieldControlProps> | null {
  if (isSingleControlElement(node)) return node
  if (Children.count(node) !== 1) return null
  const [onlyChild] = Children.toArray(node)
  return isSingleControlElement(onlyChild) ? onlyChild : null
}

/**
 * 개발 모드 게이트. `typeof process !== 'undefined'` 가드가 필요한 이유(리뷰 라운드
 * 2 N1): Vite 라이브러리 모드는 `process.env.NODE_ENV`를 치환해주지 않는다 — 이
 * 참조가 소비자의 번들에 그대로 실려 나가는데, `process` 전역이 없는 브라우저
 * 타겟에서는 `ReferenceError: process is not defined`가 던져진다. 이 사이클의 dist
 * 산출물에서 실제로 잡힌 버그라, 새로 추가하는 개발 모드 코드도 전부 이 함수를
 * 거친다.
 */
function isDevMode(): boolean {
  return typeof process !== 'undefined' && process.env.NODE_ENV !== 'production'
}

/**
 * FormField 계열(Tier 3 폼 컴포지트)의 배선을 한 곳에 모은다. id 체계, "소비자가
 * 넘긴 값이 이긴다"는 우선순위, 자식이 컨트롤 하나인지 가려내는 규칙 — 셋 다
 * 컴포넌트 본문에 인라인으로 있었는데, 다음 컴포지트(예: CheckboxGroup, Select
 * 필드)가 각자 다시 유도하면 "한 곳에서 전부 배선한다"는 FormField의 존재 이유가
 * 사라진다. 호출자가 하나뿐인 지금 뽑아 두는 편이 가장 싸다.
 *
 * 공개 API가 아니다 — `src/index.ts`에도 package.json의 `exports` 맵에도 올리지
 * 않는다(`Slot`/`cx`와 같은 판단: 한번 내보낸 API는 빼는 것이 파괴적 변경이고,
 * 나중에 더하는 것은 비파괴적이다).
 */
export function useFieldWiring({
  children,
  isRequired,
  isInvalid,
  isDisabled,
  showError,
  showHelper,
}: FieldWiringOptions): FieldWiring {
  const baseId = useId()
  const controlIdFallback = `${baseId}-control`
  const helperId = `${baseId}-helper`
  const errorId = `${baseId}-error`

  const describedById = showError ? errorId : showHelper ? helperId : undefined
  const validChild = extractSingleControlElement(children)

  if (!validChild && isDevMode()) {
    // 브리프 Step 5: "조용히 삼키지 않는다." 여러 개/텍스트/Fragment/null은 그대로
    // 렌더는 하되(swallow 금지) 배선이 적용되지 않았다는 사실을 개발자가 알 수 있게
    // 콘솔로 알린다.
    //
    // NODE_ENV 게이팅(리뷰 라운드 1 I3): React 자신의 dev 경고 전부가 프로덕션
    // 빌드에서 제거되는 것과 같은 이유 — 게이팅하지 않으면 목록 안에서 잘못 쓰인
    // FormField 하나가 렌더마다(리스트 행마다, StrictMode에서는 두 배로, SSR 서버
    // 로그에도) 콘솔 줄을 계속 찍어 Sentry breadcrumb까지 오염시킨다.
    console.error(
      '[FormField] children은 컨트롤 엘리먼트 하나여야 id/aria-describedby/' +
        'aria-invalid/required/disabled 배선이 연결된다. 지금 값은 배선 없이 그대로 렌더된다.',
    )
  }

  let control: ReactNode = children
  let controlId: string | undefined

  if (validChild) {
    const childProps = validChild.props
    const injected: InjectedControlProps = {}

    // 소비자가 직접 넘긴 값이 이긴다 — 주입은 빈 자리를 채우는 것이지 덮어쓰는 게
    // 아니다. `!== undefined`로 판정하는 이유: `<Input aria-invalid={false} />`처럼
    // 명시적으로 값을 고른 경우와 "안 넘김"을 구분해야 한다(false도 "빈 자리"가 아니다).
    controlId = childProps.id ?? controlIdFallback
    if (childProps.id === undefined) injected.id = controlIdFallback

    // 리뷰 라운드 1 C1: 값이 없을 때도 `injected[k] = v || undefined`로 키 자체를
    // 만들면 안 된다. `cloneElement`는 `for (propName in config)`로 순회하므로
    // 값이 undefined인 키도 그대로 옮겨지고, Input/Textarea/Checkbox/Radio는 전부
    // 자기 `aria-invalid={isInvalid || undefined}`를 `{...rest}` *앞에* 둔다 —
    // 그 뒤에 오는 rest의 `aria-invalid: undefined` 키가 컨트롤 자신이 이미 계산해둔
    // 값을 지워버린다. "빈 자리를 채운다"가 실제로는 "있던 값을 지운다"가 됐던
    // 지점이라, 값이 있을 때만 키를 만드는 쪽으로 고친다.
    if (childProps.required === undefined && isRequired) injected.required = true
    if (childProps.disabled === undefined && isDisabled) injected.disabled = true
    if (childProps['aria-invalid'] === undefined && isInvalid) {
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
      const consumerDescribedBy = childProps['aria-describedby']
      injected['aria-describedby'] = consumerDescribedBy
        ? `${describedById} ${consumerDescribedBy}`
        : describedById
    }

    control = cloneElement(validChild, injected)
  }

  /*
   * 주입 계약의 런타임 검증(T2). `cloneElement`는 자식이 받은 props를 실제로
   * 쓰는지까지 확인하지 못하고, 실패가 완전히 조용하다 — `id`를 흘려버리는 컨트롤을
   * 넣으면 `<label for="...">`가 아무것도 가리키지 않게 되고
   * `getByRole('textbox', { name })`이 null을 돌려주는데 아무 경고도 없다.
   * FormField는 children의 **모양**은 검증했지만 **계약**은 검증한 적이 없었다.
   *
   * 마운트 이후 그 id를 가진 노드가 문서에 실제로 있는지만 본다. effect는 훅 규칙상
   * 조건부로 호출할 수 없으므로 항상 걸어두고 본문에서 걸러낸다. 의존성을
   * controlId 하나로 두는 이유: validChild는 렌더마다 새 객체라 넣으면 effect가
   * 매 렌더 돌고, 검증하려는 것("이 id가 DOM에 도달했는가")은 id가 바뀔 때만
   * 달라진다.
   *
   * 검사를 한 틱 미루는 이유(setTimeout(…, 0)): 자식이 첫 커밋에서 null을 반환하고
   * 자기 effect에서 비로소 실제 입력을 렌더하는 패턴(예: lazy-mount, 지연 로딩)이
   * 있다. React는 같은 커밋의 passive effect를 자식→부모 순서로 한 번에 몰아
   * 실행하므로, 자식의 effect가 "이제 렌더한다"고 setState만 해둔 시점에 곧바로
   * 이어서 이 부모 effect가 동기로 돌면, 자식의 그 렌더가 아직 반영되지 않은 DOM을
   * 보고 오탐한다. 게다가 의존성이 controlId 하나뿐이라 그 id가 바뀌지 않는 한
   * 다시 돌지 않아 오탐이 철회되지도 않는다 — 소비자 컴포넌트 잘못이 아닌데도
   * 경고가 그 이름으로 나가 남는다. setTimeout(0)으로 매크로태스크 하나를 미루면
   * 그 뒤따르는 커밋(자식이 실제로 입력을 그린 커밋)이 먼저 플러시되고, 그 다음에야
   * 이 검사가 돈다. cleanup에서 타이머를 지우는 이유는 controlId가 바뀌거나
   * 언마운트될 때 이미 지난 타이머가 나중에 엉뚱한 시점에 콘솔을 찍지 않게 하기
   * 위해서다.
   *
   * 알려진 한계(의도적으로 다루지 않음): 네트워크 왕복 후에야 마운트되는 컨트롤은
   * 한 틱보다 훨씬 오래 걸리므로 이 지연으로도 여전히 오탐한다. 그 케이스까지
   * 잡으려면 폴링이나 MutationObserver 같은 무기한 대기가 필요한데, 그 비용은
   * "라벨 배선이 깨졌는지 개발 모드에서 알려주는" 이 검사의 몫을 넘어선다.
   *
   * 이 지연이 새로 만든 오탐(리뷰 N2, 의도적으로 다루지 않음): 자기 mount effect에서
   * 스스로 마운트하고 스스로 언마운트하는 컨트롤 — FormField 자신은 계속 마운트된
   * 채로 남아 있는데 그 자식만 한 틱 사이에 나타났다 사라지면, 타이머가 도는 시점엔
   * 이미 그 자식이 없어 오탐한다. 수정 전(동기) 버전에는 없던 케이스다 — 개발
   * 모드에만 걸리고 프로덕션 빌드에는 아예 존재하지 않는 코드이며, 실제로 이렇게
   * 쓰는 컨트롤도 드물다고 보고 다루지 않는다(follow-ups.md에 기록).
   */
  useEffect(() => {
    if (!controlId || !isDevMode()) return
    const timer = setTimeout(() => {
      if (document.getElementById(controlId)) return
      console.error(
        `[FormField] 자식 컨트롤이 주입된 id("${controlId}")를 자기 DOM 노드에 적용하지 ` +
          '않았다. 라벨의 htmlFor가 아무것도 가리키지 못해 컨트롤에 접근 가능한 이름이 ' +
          '없다 — props를 루트 엘리먼트까지 전달하는 컨트롤을 children으로 넘겨야 한다.',
      )
    }, 0)
    return () => clearTimeout(timer)
  }, [controlId])

  return { controlId, helperId, errorId, control }
}
