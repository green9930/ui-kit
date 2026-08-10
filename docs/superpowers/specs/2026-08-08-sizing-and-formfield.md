# 치수 재조정 + FormField — 스펙

**상태**: 결정 완료, 구현 대기
**선행**: Tier 1 25개 완료(`feat/tier1-primitives`, 39c59cb)

Tier 1 전체를 실물로 본 뒤 나온 조정이다. 토큰 값 변경과, 원래 Tier 3에 있던
`FormField`를 앞으로 당기는 두 가지로 이뤄진다.

---

## 1. 치수 토큰 변경

### 1-1. 컨트롤 높이 사다리

| 토큰 | 이전 | 이후 |
| --- | --- | --- |
| `--uikit-control-height-sm` | 2rem (32px) | **1.875rem (30px)** |
| `--uikit-control-height-md` | 2.5rem (40px) | **2.25rem (36px)** |
| `--uikit-control-height-lg` | 3rem (48px) | **2.625rem (42px)** |

`rem`을 유지한다. 소비자가 루트 폰트 크기를 키우면 컨트롤도 같이 커져야 한다 —
px로 박으면 그 성질이 사라진다.

이 사다리는 Button, IconButton, Input, Textarea가 공유한다. Foundation 스펙이
"3가지 크기를 height로 구분한다"를 컨트롤 전체 규칙으로 정했기 때문에, 하나만
바꾸면 나란히 놓았을 때 줄이 어긋난다.

**IconButton은 자동으로 따라온다.** `width = height = --uikit-control-height-*`로
고정돼 있어 1:1 비율이 유지된다. 별도 변경이 필요 없다.

### 1-2. 좌우 여백

Button, Input, Textarea 모두 동일하게 맞춘다.

| 크기 | 이전 | 이후 |
| --- | --- | --- |
| sm | `--uikit-space-3` (12px) | **`--uikit-space-2` (8px)** |
| md | `--uikit-space-4` (16px) | **`--uikit-space-3` (12px)** |
| lg | `--uikit-space-5` (20px) | **`--uikit-space-3` (12px)** |

md와 lg가 같은 여백을 갖는 것은 의도다 — 크기 구분은 높이가 맡는다.

Button의 `link` variant(`--uikit-space-1`)와 IconButton(`padding-inline: 0`)은
예외로 그대로 둔다.

### 1-3. 컴포넌트 토큰

| 토큰 | 이전 | 이후 |
| --- | --- | --- |
| `--uikit-checkbox-size-lg` | 20px | **16px** |
| `--uikit-radio-size-lg` | 20px | **16px** |
| `--uikit-spinner-size-lg` | 20px | **18px** |
| `--uikit-switch-height-sm` | 16px | **14px** |
| `--uikit-switch-height-md` | 20px | **16px** |
| `--uikit-switch-height-lg` | 24px | **18px** |
| `--uikit-switch-width-sm` | 28px | **26px** |
| `--uikit-switch-width-md` | 36px | **30px** |
| `--uikit-switch-width-lg` | 44px | **34px** |

**Checkbox와 Radio는 md와 lg가 같아진다**(14/16/16). 크기 축이 md~lg 사이에서
아무 일도 하지 않게 되는 것을 알고 내린 결정이다. 체크 글리프는 커져도 읽기
쉬워지지 않는다.

**Switch는 사다리 전체를 낮춘다.** lg만 18px로 내리면 md(20px)보다 작아져 순서가
뒤집히므로, lg 18px을 기준으로 아래를 맞췄다. 폭도 같이 줄여 가로세로 비율을
유지한다(1.86 / 1.88 / 1.89). `--uikit-switch-thumb-inset: 2px`는 그대로이므로
thumb은 10/12/14px, 이동 거리는 12/14/16px가 된다.

---

## 2. Input / Textarea 포커스 표시

`outline`을 없애고 **테두리 색 변경 + `box-shadow` 링**으로 바꾼다.

```css
.group:where(:has(.input:focus-visible)) {
  border-color: var(--uikit-color-focus-ring);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--uikit-color-focus-ring) 25%, transparent);
}
```

`outline`을 완전히 없애고 1px 테두리 색만 바꾸는 안은 채택하지 않았다. WCAG 2.4.11
(Focus Appearance)의 최소 영역·대비 요건을 1px 색 변경만으로 만족시키기 어렵기
때문이다. 링을 한 겹 두면 원하는 인상(아웃라인이 붕 뜨지 않는 모양)을 유지하면서
그 요건을 만족한다.

**정정 (2026-08-08, 최종 리뷰).** 이 문단은 원래 "Windows 고대비 모드에서 테두리 색이
강제로 덮이므로 링이 대체 표시가 되어준다"고 적고 있었다. **거꾸로였다.** forced-colors
모드는 `box-shadow`를 `none`으로 강제하고 `border-color`는 상태와 무관하게 시스템 색으로
덮는다 — 즉 **사라지는 쪽이 링이고, 살아남는 쪽이 우리가 걷어낸 `outline`이다.** 그 결과
Input/Textarea는 고대비 모드에서 포커스 표시가 아예 없어졌다(WCAG 2.4.7, Level A 위반).

그래서 포커스 규칙에 **투명 아웃라인을 함께 둔다**:

```css
outline: var(--uikit-border-width-thick) solid transparent;
outline-offset: var(--uikit-border-width-thin);
```

forced-colors 모드는 `outline-color`만 시스템 색으로 강제하고 `outline-style`/`-width`는
건드리지 않으므로, 평소에는 투명해서 안 보이고 고대비 모드에서만 실제 링으로 나타난다.
`outline`은 레이아웃을 차지하지 않으므로 높이 안정성 논거도 그대로다.

`box-shadow`는 레이아웃을 차지하지 않으므로 컨트롤 높이가 흔들리지 않는다.

`isInvalid` 상태에서는 `--uikit-color-danger-ring`을 같은 자리에 쓴다.

### 읽기 전용일 때의 포커스 (2026-08-10 결정)

읽기 전용 필드는 포커스를 받으면 **링을 회색(`--uikit-color-fg-muted`)으로 바꾸고**
테두리도 같은 회색으로 바꾼다. 유효하지 않은 상태에서는 테두리만 danger로 두고 링은
회색을 유지한다.

**정정 (2026-08-10).** 이 문단은 원래 "링을 그리지 않고 테두리만 `border-strong`으로"
였다. 두 군데가 틀렸다.

`border-strong`은 `outline` variant가 **평상시 테두리에 이미 쓰는 토큰**이고 두 컴포넌트
모두 기본 variant가 `outline`이라, 포커스 전후가 픽셀 단위로 동일했다. 없애려던 2.4.7
위반을 다른 경로로 재현한 것이다.

"링을 그리지 않는다"도 틀렸다. `--uikit-color-danger-border`와 `--uikit-color-danger-ring`은
같은 값이라, 유효하지 않은 필드에서 포커스로 달라지는 것은 원래 링 하나뿐이었다. 그것을
없애면 읽기 전용 + 유효하지 않음 + 포커스에 표시가 아무것도 안 남는다.

그래서 링을 **없애는 대신 색을 바꾼다.** primary/danger 링은 "여기 입력하세요"라는
지시적 신호지만 회색 링은 "포커스는 여기 있다"만 말한다.

**링이 무엇을 해결하고 무엇을 해결하지 못하는지 정확히 적는다** (2026-08-10 실측 정정).
3px 링은 **면적**을 만든다 — 이 파일이 "1px 테두리 색 변경만으로는 2.4.11을 만족하기
어렵다"고 적어둔 것과 어긋나지 않게 되는 건 그 때문이다. 그리고 danger 테두리처럼 색이
안 바뀌는 상태에서도 링의 등장 자체가 시각적 변화를 만든다.

**대비는 해결하지 못한다.** 다크 테마에서 테두리 상태 변화는 여전히 2.96:1이고, 링
자신의 상태 변화 대비는 `color-mix(… 25%, transparent)` 때문에 오히려 더 낮다 —
라이트 1.37:1 / 다크 1.56:1. 즉 읽기 전용 + 유효하지 않음 + 포커스는 1.56:1짜리 신호
하나만 갖는다. 이는 손대지 않은 기존 "편집 가능 + 유효하지 않음 + 포커스"(1.47:1)와
같은 수준이라 이번 변경이 만든 퇴행은 아니지만, 알려진 한계로 남는다.

읽기 전용 필드가 편집 가능한 필드와 똑같이 primary 색 링을 두르면 "여기 입력하세요"로
읽힌다. 그렇다고 표시를 완전히 지울 수는 없다 — `readonly`는 `disabled`와 달리 포커스를
받고 탭 순서에도 들어가므로(값을 선택·복사할 수 있어야 하니 그래야 한다), 표시가 없으면
키보드 사용자가 폼을 훑을 때 현재 위치를 잃는다. WCAG 2.4.7(Level A)이다.

그래서 지우는 대신 눌러쓴다. 고대비 모드용 투명 아웃라인은 그대로 둔다 — 그 모드에서는
저자가 지정한 테두리 색이 어차피 시스템 색으로 덮이므로, 아웃라인이 유일하게 남는
상태 신호다.

**소스 순서 주의.** 이 규칙은 포커스 규칙보다 뒤에 와야 이긴다. `:where()`로 감싼
`.group` 규칙들은 전부 (0,1,0)이라 동률이면 소스 순서가 승패를 가른다 — 이 사이클에서
이미 한 번 죽은 포커스 규칙을 만든 원인이다.

`--uikit-color-focus-ring`은 계속 읽힌다 — 용도가 `outline-color`에서
`border-color`/링 색으로 바뀔 뿐이다.

---

## 3. FormField (Tier 3에서 앞당김)

### 왜 지금 만드는가

Checkbox·Radio·Switch는 `children`으로 라벨을 품는데 Input만 Label을 따로 두고
소비자가 `htmlFor`/`id`를 손으로 연결한다. 이 비대칭은 이유가 있다 — 체크박스류는
라벨이 **클릭 영역의 일부**라 컨트롤 안에 있어야 하고, Input의 라벨은 위/옆에 놓이는
별개 블록이다.

그렇다고 수동 배선을 남겨둘 이유는 없다. Input에 `label` prop만 넣는 안은 문제를
반만 푼다 — HelperText와 ErrorMessage의 `aria-describedby`는 여전히 수동이고,
Textarea·Select에 같은 로직을 복제해야 한다. `FormField`가 한 곳에서 전부 배선한다.

### API

| prop | 타입 | 설명 |
| --- | --- | --- |
| `label` | `ReactNode` | 라벨 내용 |
| `hideLabel` | `boolean` | 시각적으로만 숨긴다. 접근성 트리에는 남는다 |
| `helperText` | `ReactNode` | 도움말 |
| `errorMessage` | `ReactNode` | 에러. 있으면 `helperText` 대신 표시된다 |
| `isRequired` | `boolean` | 라벨에 표식 + 컨트롤에 `required` |
| `isInvalid` | `boolean` | 컨트롤에 전파. `errorMessage`가 있으면 자동으로 참 |
| `size` | `sm \| md \| lg` | 라벨 크기. 컨트롤에는 전파하지 않는다 |
| `children` | 컨트롤 하나 | Input, Textarea 등 |

**`hideLabel`을 `boolean`으로 둔 것은 "라벨 없음"이 아니라 "시각적으로만 숨김"이다.**
라벨이 아예 없어야 하는 경우는 `label`을 넘기지 않으면 된다. 이 둘은 접근성상
다른 상태이므로 하나의 `boolean`으로 합치지 않는다.

### 배선

`useId()`로 만든 id를 기준으로 `cloneElement`로 자식 컨트롤에 주입한다.

- 컨트롤 `id` ← `<id>-control`, Label의 `htmlFor`가 같은 값을 가리킨다
- 컨트롤 `aria-describedby` ← 표시 중인 보조 텍스트의 id (helperText 또는 errorMessage 중 하나)
- 컨트롤 `aria-invalid` ← `isInvalid || errorMessage != null`
- 컨트롤 `required` ← `isRequired`

**소비자가 직접 넘긴 값이 이긴다.** `<FormField><Input id="custom" /></FormField>`는
`custom`을 쓴다. 주입은 비어 있는 자리를 채우는 것이지 덮어쓰는 것이 아니다.

`aria-describedby`만 예외로 병합한다 — 소비자 값과 FormField 값을 공백으로 잇는다.
IDREF 목록은 원래 여러 개를 담는 자리이고, 덮어쓰면 소비자가 붙인 설명이 사라진다.

**`errorMessage`가 있으면 `helperText`는 렌더하지 않는다.** 둘 다 `aria-describedby`에
넣으면 스크린리더가 도움말과 에러를 연달아 읽어 어느 쪽이 지금 상황인지 흐려진다.

### 의존 방향

FormField는 Label, HelperText, ErrorMessage를 **import한다**. Tier 3가 Tier 1을
조합하는 것은 Foundation 스펙이 허용한 방향이다("Tier 3부터는 Tier 1 컴포넌트를
조합하므로 하위 Tier 방향으로만 import한다").

반대 방향은 금지다. Input이 FormField의 context를 읽는 구조로 만들면 Tier 1이
Tier 3에 의존하게 되므로, 배선은 FormField 쪽에서 `cloneElement`로 내려보낸다.

### 다루지 않는 것

- 레이아웃 방향(라벨 위/옆) — 지금은 위 고정. 필요해지면 `orientation`을 연다
- 컨트롤 여러 개 묶기(CheckboxGroup/RadioGroup) — Tier 3의 별도 컴포넌트
