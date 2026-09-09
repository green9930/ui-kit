# 이월 항목

Foundation + Button 사이클(2026-08-05)과 Tier 1 사이클(2026-08-07)의 리뷰에서 나왔지만
그 사이클에서 고치지 않기로 한 것들. 각 항목에 왜 미뤘는지와 언제 처리해야 하는지를 적는다.

## 편할 때 처리

### `disabledAsChildProps`가 `mergeProps`를 거치지 않는다

`src/components/Button/Button.tsx`. 직접 스프레드되고 위치가 마지막이라 소비자가
넘긴 `onClickCapture`와 `tabIndex`를 체이닝하지 않고 덮어쓴다. 같은 JSX 블록에서
`{...rest}`는 소비자가 이기도록 `data-*` 뒤에 두고 있어 규칙이 어긋난다.

### 테스트 공백 두 가지

- `ClassValue`가 `number`를 포함하는데 숫자 인자를 넣는 테스트가 없다. 동작은
  올바르고 clsx와 같다(`0`은 falsy로 걸러짐).
- ref cleanup 테스트가 "cleanup 반환 ref 하나 + 일반 ref 하나"만 커버한다.
  "둘 다 cleanup 반환" 조합은 코드 추적으로만 확인됐다. 동작은 정상이고 커버리지
  문제다.

### `useFieldWiring`의 `clearTimeout` cleanup이 테스트로 잠기지 않았다 (N3, 2026-08-10)

`src/components/FormField/useFieldWiring.ts`. F2에서 마운트 후 id 검사를
`setTimeout(…, 0)`으로 미루면서 effect cleanup에 `clearTimeout(timer)`를 추가했다.
그 한 줄을 지워도 `FormField.test.tsx`의 39개 테스트가 전부 그대로 통과한다 —
지금 테스트들은 "타이머가 결국 도는가"만 보고 "언마운트/재실행 전에 지워지는가"는
보지 않기 때문이다. cleanup 자체는 맞다(controlId가 바뀌거나 컴포넌트가
언마운트될 때 이미 지난 타이머가 새 렌더 이후 시점에 엉뚱하게 콘솔을 찍는 것을
막는다) — 다만 그걸 지키는 가드가 없다. 필요한 테스트는 "검사 대상이 마운트된 채로
빠르게 재렌더/언마운트를 반복해도 타이머가 누적되어 뒤늦게 여러 번 찍히지 않는다"
같은 형태일 것이다.

### 검증 장치 세 곳의 남은 구멍 (표면 사이클 최종 재리뷰, 2026-08-13)

세 건 다 이번 사이클에서 **비차단**으로 판정했다. 고칠 때 같이 처리한다.

**1. 배럴 타입 export 검사는 개수만 본다.** `src/index.type-exports.test.ts`의 런타임
절반은 `export type` 이름의 **개수**를 튜플 길이와 비교한다. 삭제는 잡지만(그건
`tsc`가 이미 잡는다) **이름 교체는 못 잡는다** — 재리뷰어가 probe로 확인했다:
`CardVariant as CardTone`으로 바꾸면 개수가 79로 같아 vitest는 통과하고 `tsc`만
실패한다. 반대로 `tsc`가 못 잡는 방향(공개 타입이 **새로** 늘었는데 튜플에 안 박히는
경우)은 이쪽만 잡으므로 지울 대상은 아니다. 개수 대신 **이름 집합**을 비교하면
공짜로 닫힌다.

**2. `verify-use-client.mjs`의 src 파생 정규식이 과다 계수할 수 있다.**
`/import[\s\S]*?from\s*['"]react['"]/g`가 첫 `import` 키워드부터 훑으므로 앞선
비-react import를 삼킨다 — `import { useState } from './hooks'` 다음에
`import type { ReactNode } from 'react'`가 오면 src만 세고 dist는 안 세서 기대치가
42, 실제 41이 되어 **빌드가 근거 없이 실패**한다. 안전한 방향의 취약함이라 급하지
않다.

**3. `React.useState` 형태는 두 판정 모두 놓친다(기존 구멍).**
`import * as React from 'react'` 또는 `import React from 'react'` 뒤에
`React.useState(...)`를 쓰면 트리거 판정에 안 걸려 `'use client'` 없이 배포되고
가드는 초록으로 남는다. src/dist 양쪽이 똑같이 놓쳐 대칭이라 하한선은 어긋나지
않는다. 이번 diff가 만든 것이 아니다.

덧붙여, 이 스크립트의 src glob은 `vite.config.ts:12-14`의 엔트리 glob과 **문자 단위로
같다**. 그 일치가 안전성의 근거인데(파생이 놓치는 파일은 빌드도 안 되므로 dist 그래프에
못 들어온다) 어디에도 적혀 있지 않다. vite 쪽만 바꾸면 하한선이 조용히 어긋난다.

### `readOverrides`의 shape 검증

`.storybook/tokenControl.ts`. 최종 픽스에서 가드를 넣었으므로 해결됐지만, 같은
패턴을 다른 개발 도구 코드에 복사할 때 주의한다.

## 결정이 필요한 것

### `ElementType` 캐스트가 타입 체크를 끈다

`src/components/Button/Button.tsx`의 `const Component: ElementType`은 `asChild`
분기의 유니온 타입 문제를 피하는 데 필요하지만, 반환되는 JSX 전체의 prop 타입 검사를
끈다. `data-schemee`나 `aria-buzy` 같은 오타가 컴파일을 통과한다. 같은 패턴을 쓸
컴포넌트가 많으므로 대안이 있는지 한 번 검토한다.

## 처리하지 않기로 한 것

### `engines` 필드

Node 하한은 `vitest`/`jsdom` 같은 devDependency에서 온다. `engines`는 **소비자**를
제약하는데 이 패키지는 Node 런타임 요구가 없는 브라우저 코드다. 추가하면 구형 Node로
번들러를 돌리는 사람에게 근거 없는 경고만 낸다. 개발 환경을 고정하려면 `.nvmrc`를 쓴다.

### `text-decoration-thickness: 2px`

하드코딩 금지 제약의 예외 목록에 명시되지 않았지만, `outline-width`나
`text-underline-offset`과 같은 범주의 1~2px 장식 상수이고 테마화 가치가 없다.
토큰으로 만들면 노이즈만 는다.

### Button의 non-`asChild` 분기가 항상 Fragment로 감싼다

스피너가 `null`일 때도 감싸지만 React가 알아서 처리한다. 기능상 no-op이라 손대지 않는다.

### 스피너 테두리 두께 `2px`

아이콘 크기를 12/14/16px로 줄인 뒤(`fa146b2`) 상대적으로 두꺼워 보일 수 있어
1.5px 후보를 열어뒀지만, 실물 확인 후 **2px 유지로 확정**했다(2026-08-07). 다시
꺼내지 않는다.

값은 그대로지만 **어디서 오는지는 2026-08-08 최종 리뷰에서 바뀌었다** — 아래
"스피너 테두리는 토큰에서 온다" 항목 참고. 이 항목이 예전에 "토큰화도 하지 않는다"고
적어둔 문장은 삭제했다.

---

# 최종 리뷰(2026-08-08)에서 결정한 것

npm 공개 배포 직전 전체 브랜치 리뷰. 위에서 열려 있던 결정을 여기서 닫는다.

## 스피너 테두리는 토큰에서 온다

저장소 안에 서로 모순되는 답이 둘 있었다 — `tokens.css`와 스펙 §4-4는 "Button 내부
스피너와 토큰을 공유한다"고 하고, `IconButton.module.css`의 주석과 이 문서는 "토큰은
공개 Spinner 전용이고 사설 스피너는 2px 하드코딩"이라고 했다.

**토큰 공유 쪽을 채택한다.** 근거는 토큰의 존재 이유 자체다. 세 스피너(공개 Spinner,
Button, IconButton)는 "컴포넌트끼리 import하지 않는다"는 규약 때문에 코드를 공유할 수
없고, 그래서 시각적 일치를 토큰 하나에 맡기기로 한 것이다. 사설 쪽이 2px을 박아두면
소비자가 `--uikit-spinner-border: 3px`으로 덮었을 때 `<Spinner />`만 두꺼워지고 로딩
중인 `<Button />`은 그대로라, 토큰이 막으려던 바로 그 갈라짐이 그대로 발생한다.
"1~2px 장식 상수는 토큰으로 만들지 않는다"는 예외는 *토큰을 새로 만들지 말라*는
뜻이지 *이미 있는 토큰을 무시하라*는 뜻이 아니다. Task 5 리뷰도 같은 결론을 내고
"Button은 이 diff 밖이라 Task 7에서 처리"로 미뤄뒀었다(progress.md).

`Button.module.css`와 `IconButton.module.css`가 이제 `--uikit-spinner-border`를 읽고,
양쪽에 회귀 테스트가 붙었다. 반대 주장을 담고 있던 IconButton 주석은 삭제했다.

## `font-family` 반복은 그대로 둔다 (명시적 보류)

"컴포넌트가 스무 개로 늘기 전에 공유 partial이나 린트 규칙"이라고 적어뒀던 항목.
26개가 됐고 임계치는 이미 지났으므로, 기록 없이 더 미루지 않고 여기서 판단한다.

**보류한다.** 지금 실제로 발생한 비용이 0이다 — 26개 스타일시트 전부에 선언이 들어
있고(최종 리뷰에서 확인), 빠뜨린 파일은 없다. 반면 해법 쪽 비용은 작지 않다:
CSS Modules에서 `@import`한 partial은 각 모듈에 내용이 복제되거나 클래스 이름 해싱과
얽히고, 린트 규칙은 stylelint를 새 devDependency로 들이는 일이다. 실제 회귀가 한 번
나면(선언을 빠뜨린 컴포넌트가 리뷰를 통과하면) 그때 stylelint 규칙 하나를 추가한다 —
그 회귀는 테스트로도 잡히므로 조기 도입할 유인이 약하다. 임계치를 "개수"에서
"실제 누락 1회"로 바꾼 것이 이 결정의 내용이다.

## `Slot`과 `cx`는 공개하지 않는다

`dist/utils/Slot.js`와 `dist/utils/cx.js`는 빌드되지만 `exports` 맵으로 도달할 수 없다.
최종 게이트이므로 열어둔 채 배포하지 않고 닫는다.

**공개하지 않는다(현행 유지).** npm 공개 배포라 한번 내보낸 API는 영원히 지원해야
하고, 빼는 것은 파괴적 변경이지만 나중에 더하는 것은 비파괴적이다 — 스펙 §4-2가
`asChild` 범위를 정할 때 쓴 것과 같은 논리다. `Slot`은 아직 자체 ref 합성·React 19
cleanup 규약이 내부 사정에 묶여 있어(Task 0에서 구조를 한 번 바꿨다) 공개 계약으로
얼리기에 이르다. `cx`는 clsx 3줄짜리 재구현이라 소비자가 아쉬우면 clsx를 쓰면 된다.
실제 요청이 오면 그때 `exports` 맵에 서브패스를 연다.

## VisuallyHidden 클립 블록의 세 번째 복제가 나오면 뽑는다

같은 8줄(`position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden;
clip: rect(0 0 0 0); white-space: nowrap; border: 0`)이 지금 **두 곳**에 있다 —
`VisuallyHidden.module.css`와 `FormField.module.css`의 `.hiddenLabel`(그리고
Checkbox/Radio/Switch의 네이티브 input 클립은 같은 기법이지만 목적이 달라 별도로 센다).

지금은 뽑지 않는다. 두 번째 복제는 "복제가 문제인지" 아직 모르는 상태이고,
CSS Modules에서 공유 블록을 만드는 방법이 전부 비용이 있다 — `@import`한 partial은
각 모듈에 내용이 복제되거나 클래스 이름 해싱과 얽히고, `composes:`는 CSS Modules
전용 문법이라 소비자가 이 CSS를 다른 도구로 다시 처리할 때 깨진다. **세 번째 복제가
생기는 순간** 그때 뽑는다(그때는 "우연히 같은 CSS"가 아니라 "공유해야 하는 규칙"이
확정된 것이다). `font-family` 반복에 대해 내린 판단과 같은 형태의 임계치다.

## 스타일시트 안의 소스 순서 규약: size → variant → state → disabled → 예외

이 사이클에서 실제 회귀를 낳은 규약이라 계획서(사이클과 함께 사라진다)가 아니라
여기에 적어 남긴다. 이 저장소의 조건부 규칙은 `.x` 뒤 조건을 전부 `:where()`로
감싸 specificity를 (0,1,0)에 고정하므로 **경쟁하는 규칙들이 항상 동률**이고, 승패는
소스 순서 하나로 갈린다.

`aa706d9`에서 Input/Textarea의 포커스 규칙이 variant 규칙보다 위에 있어 `border-color`가
항상 졌다 — 포커스가 걸려도 테두리 색이 절대 바뀌지 않는, 죽은 규칙이 배포 직전까지
살아 있었다. 규칙이 무엇을 선언하는지만 확인하는 테스트는 이것을 잡지 못한다(그
테스트들은 초록불이었다). 새 규칙을 추가할 때는 (1) 위 순서 안의 제자리에 넣고,
(2) 같은 속성을 선언하는 다른 규칙이 있으면 실제 엘리먼트에서 `getComputedStyle`로
"이겼는지"까지 확인한다.

## outline-offset 2px은 토큰화하지 않았다

`--uikit-focus-ring-width`를 도입하면서(최종 리뷰 I1) 일곱 컴포넌트의 `outline: 2px`은
토큰이 됐지만 `outline-offset: 2px`은 리터럴로 남겼다 — 위 `text-decoration-thickness: 2px`
항목과 같은 범주의 1~2px 장식 상수로 본다. 포커스 표시 전체를 키우려는 소비자가
오프셋만 못 바꿔 아쉬워하는 사례가 나오면 그때 `--uikit-focus-ring-offset`을 연다.

## Checkbox/Radio도 24px 타겟 바닥 아래다

Switch는 최종 리뷰 I5에서 처음 `--uikit-switch-hit-pad`(균일 padding)로 올렸지만, 같은
검토를 Checkbox(14/16/16px)와 Radio(14/16/16px)에도 해야 한다. 둘 다 라벨(children)이
클릭 영역의 일부라 라벨이 있으면 타겟이 충분히 커지는 경우가 많지만,
`<Checkbox aria-label="동의" />`처럼 라벨 없이 쓰면 Switch와 똑같이 WCAG
2.5.8(Target Size, Minimum)의 24×24 바닥 아래다.

**갱신(2026-08-10 잔여 수정 사이클):** Switch 쪽의 방식이 바뀌었다 — 균일 padding은
트랙마다 높이가 달라 sm만 정확히 24px이고 md/lg는 26px/28px로 초과했던 것을,
`min-block-size`/`min-inline-size`로 바꿔 세 크기 모두 정확히 24px로 고쳤다(follow-ups.md
가 아니라 `src/styles/tokens.css`의 `--uikit-target-size-min`이 새 진실의 소재다).
이 토큰은 Switch 전용이 아니라 **공유** 토큰으로 이름 붙였으므로, 다음에 Checkbox/Radio를
손볼 때는 새로 만들지 말고 이 토큰을 그대로 물려받는다. 같은 부작용(발자국이 커짐,
Switch 항목의 근거 참고)이 있어 한 번 더 실물로 보고 정하는 편이 낫다고 판단해 미뤘다.
**다음 사이클에서 닫는다.**

# 알려진 한계

고칠 대상이 아니라, 이 설계를 쓰는 사람이 알고 있어야 하는 성질.

## `useFieldWiring`의 한 틱 지연이 새로 만든 오탐 (N2, 2026-08-10)

F2에서 마운트 후 id 검사를 `setTimeout(…, 0)`으로 미뤄 "자식이 자기 effect에서야
렌더하는" 지연 마운트의 오탐을 없앴는데, 그 지연 자체가 다른 오탐 하나를 새로
만든다: 자기 mount effect에서 **스스로 마운트하고 스스로 언마운트**하는 컨트롤
(`FormField`는 계속 마운트된 채로 남아 있는데, 그 자식만 한 틱 사이에 나타났다
사라지는 경우) — 타이머가 도는 시점엔 이미 그 자식이 사라져 있어 여전히
오탐한다. 수정 전(동기) 버전에는 없던 케이스다.

개발 모드에만 걸리고(`isDevMode()` 게이트) 프로덕션 빌드에는 이 코드 자체가
없으며, 실제로 컨트롤이 마운트 직후 스스로 사라지는 패턴은 드물다고 보고
다루지 않는다 — 코드 주석(`useFieldWiring.ts`)에도 같은 내용을 남겼다.

## Switch는 차지하는 자리가 트랙보다 크다

`min-block-size`/`min-inline-size`로 `--uikit-target-size-min`(24px)을 걸어 두어, 세로
발자국이 트랙 높이가 아니라 세 크기 모두 정확히 24px이다(최종 리뷰 I5, 2026-08-10
잔여 수정 사이클에서 균일 padding 방식을 이 방식으로 바꿔 md/lg의 26px/28px 초과를
없앴다). 음수 margin으로 상쇄하지 않은 것은 의도다 — 상쇄하면 세로로 쌓인 스위치들의
타겟이 서로 겹쳐 WCAG 2.5.8을 다시 깨고, 소비자가 `style`에 margin 한 줄만 넣어도
상쇄가 통째로 날아간다. "차지하는 자리 = 누를 수 있는 자리"를 택한 결과이고, 텍스트
사이에 인라인으로 놓으면 그 줄의 높이가 24px로 오른다(라벨 폰트가 그보다 크면 라벨
쪽이 이긴다 — min이라 바닥일 뿐 상한이 아니다).

## `children`이 컨트롤인지는 타입으로 막을 수 없다

`FormFieldProps.children`은 `ReactElement<FieldControlProps>`지만 이것이 자식을
걸러주지는 않는다 — JSX 표현식의 타입은 React 타입 정의상 `ReactElement<any, any>`라
`<FormField><Divider /></FormField>`도 그대로 컴파일된다. 타입이 실제로 지켜주는 것은
**주입하는 객체 쪽**(키 오타, 값 타입)이고, 계약 위반은 `useFieldWiring`의 개발 모드
검사가 런타임에 잡는다(마운트 후 주입한 id가 문서에 있는지 확인). 이 한계는 React의
JSX 타이핑에서 오는 것이라 이 저장소에서 닫을 수 없다.

## 비어 있는 `role="status"`는 마운트 시 읽히지 않을 수 있다

`src/components/Spinner/Spinner.tsx`. 자손 콘텐츠가 없는 `role="status"`가 이미 busy인
상태로 DOM에 추가되면, 대부분의 라이브 리전 구현이 그 순간을 *변화*로 보지 않아 읽어주지
않는다. 접근 가능한 *이름* 계산은 정확하다(`getByRole('status', { name: 'Loading' })`이
해석된다) — 그것과 "스피너가 나타나는 순간 스크린리더가 읽어준다"는 서로 다른 보장이다.

이월 항목이 아니라 한계로 분류한다. `role="status"` 패턴 자체의 구조적 성질이고,
제대로 고치려면 **이미 마운트된 빈 라이브 리전을 나중 렌더가 채우는** 형태여야 하는데
그건 조합 시점의 관심사라 자기 완결적인 Spinner 하나가 스스로 마련해줄 수 없다.
Tier 3에서 이 패턴을 제공하는 컴포넌트(예: `LiveRegion`)를 만든다면 그때 다시 본다.
진단과 근거는 `Spinner.tsx`의 주석에 그대로 남아 있다.

## 토큰 스타일시트의 로드 순서는 관례로만 보장된다

26개 컴포넌트 소스가 전부 `import '../../styles/tokens.css'`를 자기 CSS Modules import
**위에** 두고 있고, 이 순서를 강제하는 장치는 없다. 순서가 뒤집혀도 지금은 무해하다 —
`tokens.css`가 담고 있는 것은 특이도 0인 커스텀 프로퍼티 선언과 `color-scheme`뿐이라
컴포넌트 규칙과 겹칠 지점이 없고, 커스텀 프로퍼티는 선언 위치가 아니라 참조 시점에
해석되기 때문이다.

(이것은 파일 *사이의* 로드 순서 이야기다. 한 스타일시트 *안의* 규칙 순서는 규약이
아니라 정합성 요건이고, 위 "스타일시트 안의 소스 순서 규약" 항목에 따로 적었다.)

기록해두는 이유는 이게 **앞으로의 편집을 제약하기 때문**이다. `tokens.css`에 특이도가
0이 아닌 실제 스타일 규칙(예: `.something { ... }`이나 리셋 성격의 선언)을 넣는 순간
이 관례가 정합성 요건으로 승격되고, 그때는 순서를 강제할 장치가 필요해진다. 그러지
않으려면 `tokens.css`는 계속 "선언만 있는 파일"로 유지한다.

## 읽기 전용 + invalid + 포커스는 대비 신호가 1.56:1짜리 하나뿐이다 (N1, 2026-08-10)

`Input.module.css`/`Textarea.module.css`. 읽기 전용 필드가 포커스를 받으면 링을
`--uikit-color-fg-muted`로 켠다(스펙 §2 "읽기 전용일 때의 포커스"). invalid한
값에서는 danger 테두리를 그대로 두고 이 링만 더하는데, 그 상태의 유일한 진짜
상태-변화 신호가 링 자신이다 — 그리고 그 신호의 대비는 라이트 1.37:1, 다크
1.56:1이다(`color-mix(… 25%, transparent)`가 만드는 25% 알파 회색이라 낮다).
WCAG 2.4.11의 3:1에 못 미친다.

**퇴행은 아니다.** 손대지 않은 기존 editable + invalid + 포커스도 1.47:1로 같은
수준이다 — `--uikit-color-danger-border`와 `--uikit-color-danger-ring`이
`semantic.css`에서 완전히 같은 값이라, invalid한 필드는 애초에 이 축에서 여유가
없었다. 이번 사이클은 그 기존 한계를 읽기 전용 쪽으로 옮겨 왔을 뿐 새로 만들지
않았다.

**근본 해법은 danger-border와 danger-ring을 다른 단계로 쪼개는 것이다.** 지금은
두 토큰이 같은 값을 가리키도록 정의돼 있어(스타일링 의도가 아니라 아직 분리할
이유가 없어서 하나로 묶여 있었다) 포커스로 인한 색 변화 자체가 없다. 별도 단계로
쪼개면 editable/read-only 양쪽의 invalid+포커스 모두 테두리 색 변화만으로 3:1을
만족시킬 수 있다. 지금 사이클에서는 하지 않는다 — 두 danger 토큰의 관계를
바꾸는 일은 이 색 축을 쓰는 모든 컴포넌트에 영향을 주는 별도 결정이다.

## `.focus()` 직후 `getComputedStyle`은 transition의 t=0 값을 본다 (cascade layer 사이클, 2026-08-11)

`:focus-visible`은 스크립트로 `.focus()`를 호출해도 텍스트 입력류 엘리먼트에서는
정상적으로 매칭된다 — `element.matches(':focus-visible')`이 `true`를 돌려주고,
`:has(input:focus-visible)` 같은 규칙도 실제로 걸린다. 문제는 그 다음 줄이다:
`.focus()`를 호출한 **바로 다음 줄**에서 `getComputedStyle`을 읽으면, `border-color`/
`box-shadow`처럼 `transition`이 걸린 속성은 이제 막 시작된 애니메이션의 **t=0(전이 시작
직전) 값**을 관측하게 된다 — 이 저장소의 `.group`(Input/Textarea)은
`transition: border-color, box-shadow`를 갖고 있어 정확히 이 함정에 걸린다.

관찰되는 증상이 "규칙이 안 걸렸다"와 똑같아서 원인을 가리키기 어렵다: 배경/테두리
색이 기대한 값이 아니라 이전 상태 값(또는 그 중간값)으로 보인다. jsdom이 아니라
**실제 Chrome에서도** 재현된다 — jsdom의 한계(§ 아래 항목들)와는 다른 범주의 함정이다.

**해법은 전이가 끝날 시간을 준 뒤에 읽는 것이다** — 실제 사용자 흐름(키보드 Tab 등)으로
포커스를 옮기고 나서 `requestAnimationFrame` 한두 번 또는 transition duration만큼
기다린 뒤 `getComputedStyle`을 호출하면 안정된 최종 값을 읽는다. 이 저장소에서 이
함정이 **세 번째로** 나왔다 — 매번 "규칙이 안 걸린다"는 오진으로 이어질 뻔했으므로,
`:focus-visible`/`:hover`/`:active` 등 transition이 걸린 상태 전환을 실측할 때는
습관적으로 안정화를 기다리는 단계를 넣는다.

## jsdom은 `var()` 참조 문자열을 돌려줄 뿐 실제 색으로 계산하지 않는다 — 토큰 충돌을 못 잡는다 (2026-08-10)

이 사이클의 C1(라운드 2)과 C3(라운드 3)는 둘 다 같은 결함 종류였다: 이름이 다른
두 토큰(`--uikit-color-border-strong`/`--uikit-color-focus-ring`이 아니라, 정확히는
어떤 상태에서 쓰는 토큰이 *다른 상태가 이미 쓰고 있는* 토큰과 같은 값을 가리키는
경우 — border-strong=outline variant의 쉬는 테두리, danger-border=danger-ring)가
결국 같은 색으로 계산돼, "포커스 시 테두리 색이 바뀐다"는 규칙이 실제로는 아무 것도
바꾸지 못했다. 두 번 다 테스트는 초록불이었고, 리뷰가 Chrome에서 실측해서만 잡았다.

이건 테스트를 더 열심히 쓴다고 막을 수 있는 종류가 아니다 — jsdom의
`getComputedStyle`은 `var(--uikit-color-x)`를 실제 rgb 값으로 리졸브하지 않고
참조 문자열 그대로 돌려준다(이 저장소의 다른 여러 테스트가 의존하는 바로 그
성질이다 — "토큰이 바뀌었는지"를 `toBe('var(--uikit-color-x)')`로 확인할 수
있는 이유). 그래서 `--token-a`와 `--token-b`가 우연히든 의도로든 같은 값을
가리키는 상태를, jsdom 테스트는 **구조적으로** 구분하지 못한다 — 두 문자열은
다르니 "규칙이 다른 값을 선언한다"까지는 보이지만, "그 두 선언이 실제로는 같은
색이라 아무 것도 안 보인다"는 jsdom이 절대 알 수 없다.

**방어선은 하나뿐이다: 새 상태 조합을 추가할 때마다 실제 브라우저에서 픽셀을
재본다.** 특히 "이 상태에서 바뀌는 시각 속성이 정확히 무엇인가"를 각 토큰의
실제 계산값까지 추적해 확인해야 한다 — 토큰 이름이 다르다는 사실에 의존하지
않는다.


## `box-shadow`는 숏핸드가 아니다 — 하지만 `border-radius`와 `gap`은 맞다 (표면 사이클, 2026-08-13)

"`var()`를 담은 숏핸드는 jsdom이 확장하지 못한다"는 규약의 **목록이 틀려 있었다.**
표면 사이클의 스펙 초안이 `box-shadow`를 그 목록에 넣었는데, `box-shadow`는 숏핸드가
아니다 — 확장되는 롱핸드가 없으므로 확장 실패라는 것 자체가 성립하지 않는다. 구현자가
probe로 반증했고 리뷰어가 독립적으로 재현했다. 캐스케이드 승자도 정상 반영된다.

다만 선언이 하나도 없는 엘리먼트의 `box-shadow` 계산값은 `none`이 아니라 **빈 문자열**
이다. "그림자가 꺼져 있다"를 단언하려면 기준 규칙에 `box-shadow: none`을 명시해야 한다
— 그러지 않으면 `''`이 나오는데, 이는 "스타일시트가 아예 로드되지 않았다"와 구분되지
않는다.

**반대로 `border-radius`와 `gap`은 진짜 숏핸드인데 저장소 전체가 롱핸드처럼 단언하고
있다.** Alert 리뷰가 probe로 확인했다 — 소비자가 `border-top-left-radius: 99px`를
선언해도 `border-radius` 읽기는 `var(--uikit-alert-radius)` 그대로이고(모서리만 99px로
바뀐다), `row-gap: 88px`도 마찬가지다. 즉 이 두 속성에 대한 소비자 오버라이드 검증은
**구조적으로 통과할 수밖에 없다.**

Alert에서는 고쳤고(네 모서리 롱핸드 + `row-gap`/`column-gap`), **Card도 최종 리뷰(M-5)에서
같이 고쳤다** — Card는 `--uikit-card-radius`에 테스트가 아예 없던 상태여서, 네 모서리
롱핸드로 펴면서 "토큰을 읽는가"와 "한 모서리 오버라이드가 단언에 실제로 반영되는가"를
같이 넣었다(`Card.test.tsx`). 같은 자리에서 probe로 재확인한 사실: 숏핸드로 두면
소비자의 `border-top-left-radius: 99px`가 실제로 이겨서 모서리는 `99px`가 되는데
`border-radius` 읽기는 `var(--uikit-card-radius)` 그대로다.

**남은 목록은 여기 적혀 있던 것보다 길다.** 위 목록(12개)을 그대로 믿지 말라는 것이 이
항목의 교훈이 됐다 — 최종 리뷰에서 `grep -nE '^\s*(border-radius|gap):' src/components/*/*.module.css`로
다시 세어 보니 Card를 뺀 뒤에도 **19개**가 남는다. 원래 목록이 8개(Code, Divider,
FormField, Kbd, Link, ProgressBar, Skeleton, Spinner)를 빠뜨리고 있었다:

Avatar, Badge, Button, Checkbox, Code, Divider, FormField, IconButton, Input, Kbd, Link,
ProgressBar, Radio, Skeleton, Spinner, Stack, Switch, Tag, Textarea.

`Grid.module.css:18-19`만 무관한 이유로 이미 `gap`을 쪼개 뒀고, Alert와 Card는 이제
목록 밖이다. **이번 사이클에서도 나머지를 쓸지 않은 이유는 범위 때문이다.** 다음에 이
파일들을 손볼 때 같이 정리하고, 그때까지 이 두 속성의 Layer-2 오버라이드 테스트는
"검증됨"이 아니라 "통과할 수밖에 없음"으로 읽는다.

## 롱핸드 분할은 jsdom 가시성 장치이지 배포되는 CSS의 성질이 아니다 (표면 사이클, 2026-08-13)

`padding`과 `border`를 네 롱핸드로 쪼개는 규약은 테스트에서 캐스케이드 승자를 읽기
위한 것인데, **프로덕션 미니파이어가 그걸 도로 합친다.** Alert 리뷰가 빌드 산출물에서
확인했다 — `dist/assets/components/Alert/Alert.uikitcss.css`는 `border-color:#0000`과
`flex:auto`를 싣는다.

동작은 옳다. 합쳐지더라도 소스 순서(기본 `.alert`가 `:where([data-variant=outline])`
보다 먼저, 같은 특이도라 뒤가 이김)가 보존되므로 실제 브라우저 결과는 같다.

기록해두는 이유는 **CSS 주석들이 이 분할을 마치 배포되는 보장인 것처럼 서술하기
때문이다**(`Container.module.css:10-22`가 원형이고 이후 컴포넌트들이 그 문구를 물려받았다).
소비자에게 도달하는 CSS를 근거로 무언가를 주장할 때 이 주석들을 인용하면 안 된다.
Card와 나머지 컴포넌트 전부에 똑같이 해당한다.

## 커스텀 프로퍼티 치환은 *선언한* 엘리먼트에서 일어난다 (그림자 사이클, 2026-08-18)

"토큰에 `var()`를 넣어두고 컴포넌트가 그 변수를 채우면 사용 지점에서 해석된다"는
설계는 **작동하지 않는다.** 그림자 기하를 토큰으로 빼려다 시도했고, 실제 Blink에서
반증됐다.

```css
:root { --geometry-sm: 0 1px 2px var(--composed); }   /* --composed는 :root에 없다 */
.card { --composed: rgb(0 0 0 / 0.07);
        box-shadow: var(--geometry-sm); }             /* → none. 그림자가 통째로 사라진다 */
```

`var(--composed)`는 `--geometry-sm`이 **선언된 `:root`에서** 치환되고, 거기엔 그
프로퍼티가 없으므로 토큰 전체가 guaranteed-invalid가 된다. 자손은 이미 치환이 끝난
텍스트를 상속받으므로 `.card`가 나중에 `--composed`를 채워도 소용이 없다.

대조 실험이 원인을 못박는다: `:root { --composed: red }` + `.card { --composed: blue }`
에서 엘리먼트 자신의 프로퍼티는 blue로 읽히는데 기하 토큰은 `0 1px 2px rgb(255 0 0)`을
상속해 **빨강으로 렌더된다.**

**되는 방법은 토큰에 `var()`를 넣지 않고 사용 지점에서 이어 붙이는 것이다:**

```css
:root { --geometry-sm: 0 1px 2px; }                   /* 색 없음 */
.card { box-shadow: var(--geometry-sm) color-mix(…); }
```

**이 함정은 jsdom이 구조적으로 판정하지 못한다.** `getComputedStyle`이 `var()` 참조
문자열을 그대로 돌려주므로 두 설계 모두 초록불이 뜨고 아무것도 증명하지 못한다. 실제
브라우저에서만 갈린다 — 위 "jsdom은 `var()` 참조 문자열을 돌려줄 뿐" 항목과 같은
계열의 사각지대다.

## Tier 1 컴포넌트 22개는 이제 `'use client'`가 필요 없을 수 있다 (2026-08-11)

`composeRefs`가 합칠 ref가 없을 때 `undefined`를 반환하게 바뀌면서(Tier 2 전제 작업)
`asChild` 경로도 서버 안전해졌다. 그 결과 `forwardRef`만 쓰고 client-only 훅을 안 쓰는
컴포넌트 22개는 지시문 없이도 Server Component에서 렌더된다 — `verify-use-client.mjs`가
그 성질을 판정하고 있고, 실제로 예외로 빠진다.

**떼면 Next.js 소비자의 클라이언트 번들이 줄어든다.** 페이지가 `Text`·`Heading`·`Badge`
같은 걸 쓴다고 클라이언트 경계가 생기지 않게 된다.

지금 떼지 않은 이유는 범위 때문이지 위험 때문이 아니다. 떼려면 22개가 정말 서버에서
렌더되는지 실제 소비자로 확인해야 하고(그게 이 저장소에서 CSS·RSC 주장을 다루는
방식이다), 어느 것이 클라이언트 경계인지가 공개 계약의 일부라는 점도 정리해야 한다.
