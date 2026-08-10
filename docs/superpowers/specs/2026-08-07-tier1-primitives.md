# Tier 1 Primitives — 배치 스펙 (초안)

**상태**: 변수화 항목 선택 대기
**범위**: 순수 element 25개를 한 사이클로 진행
**제외**: ButtonGroup, CopyButton, Portal — 조합/동작 성격이라 별도 사이클
**선행 완료**: Button, `Slot`, `cx`, Foundation 토큰

Foundation 스펙(`2026-08-05-ui-kit-design.md`)의 공통 규약을 그대로 상속한다. 이
문서는 그 위에서 25개가 **무엇을 변수로 열고 무엇을 닫는지**만 정한다.

---

## 1. 이 배치가 Button에서 물려받는 것

재확인만 하고 논의하지 않는다.

- **3층 커스터마이즈**: 토큰 오버라이드(`:where(:root)`, 특이도 0) → `className` 병합 → 네이티브 props + `asChild`
- **특이도 규약**: 컴포넌트 CSS의 `.x` 뒤에 오는 조건은 전부 `:where()`로 감싸 (0,1,0) 유지. `.x` 자체는 감싸지 않는다(`font-family` 예외만)
- **소스 순서**: size → variant → 상태(hover/active) → disabled → 예외 → fullWidth
- **하드코딩 금지**: 고정 치수는 `tokens.css`의 `:where(:root)`에 컴포넌트 토큰으로 올린다
- **`asChild`**: 다형성은 `as` prop이 아니라 `asChild` + `Slot`으로 통일
- **`data-*` 속성으로 상태 표현**: `data-size`, `data-variant`, `data-disabled`, `data-invalid`
- **폰트 상속**: 스타일시트마다 `:where(.x) { font-family: var(--uikit-font-family, inherit) }`

### 이 배치 시작 전 선결

`composeRefs` 메모이제이션 수정(`src/utils/Slot.tsx`). `follow-ups.md`에 "두 번째
`asChild` 컴포넌트 전에"로 기록된 항목이고, 이 배치는 25개가 전부 `asChild`를 탄다.
**Task 0으로 먼저 처리한다.**

---

## 2. colorScheme을 갖는 컴포넌트 (확정)

색이 **의미를 나르는** 8개만 스킴 슬롯을 읽는다.

| 갖는다 | 안 갖는다 |
| --- | --- |
| Link, Checkbox, Radio, Switch, Badge, Tag, Spinner, ProgressBar | IconButton\*, Input, Textarea, Label, HelperText, ErrorMessage, Text, Heading, Avatar, Icon, Code, Kbd, Skeleton, Divider, Image, AspectRatio, VisuallyHidden |

\* IconButton은 Button의 스킴을 그대로 쓴다 — 새로 여는 게 아니라 상속이다.

**따라오는 결정**: Foundation 스펙이 "colorScheme 없는 컴포넌트가 나오면 그때
추가한다"고 미뤄둔 전역 `--uikit-color-focus-ring`을 **지금 추가한다**. Input/Textarea가
정확히 그 경우다(포커스는 받지만 스킴은 없음).

```css
:where(:root)          { --uikit-color-focus-ring: var(--uikit-color-primary-500); }
:where([data-theme='dark']) { --uikit-color-focus-ring: var(--uikit-color-primary-400); }
```

스킴을 가진 컴포넌트는 계속 `--uikit-scheme-focus-ring`을 읽는다. 두 토큰이 공존하되
읽는 주체가 갈린다.

---

## 3. 새로 필요한 Foundation 토큰

25개를 병렬로 굴리려면 **토큰이 먼저 확정돼야 한다**. 여기가 이 배치의 실제 병목이다.

### 3-1. semantic.css 추가

| 토큰 | light | dark | 쓰는 곳 |
| --- | --- | --- | --- |
| `--uikit-color-focus-ring` | primary-500 | primary-400 | Input, Textarea |
| `--uikit-color-input-bg` | `#fff` | gray-800 | Input, Textarea |
| `--uikit-color-skeleton` | gray-200 | gray-700 | Skeleton |
| `--uikit-color-skeleton-shine` | gray-100 | gray-600 | Skeleton |

**`--uikit-color-fg-subtle`은 만들지 않는다** (2026-08-07 결정). 처음엔 `fg` / `fg-muted`
아래 한 단계를 두려 했으나, 실측해 보니 `fg-muted`가 이미 AA 바닥에 붙어 있다 —
라이트 gray-500 = 4.76:1, 다크 gray-400 = 6.96:1. 한 단계 더 옅은 조합(라이트 gray-400
= 2.56:1, 다크 gray-500 = 3.75:1)은 둘 다 4.5:1 미달이다. **그보다 옅으면서 AA를
통과하는 세 번째 텍스트 색은 이 그레이 램프에 존재하지 않는다.**

HelperText와 placeholder는 `fg-muted`를 쓰고, 라벨과의 구분은 색이 아니라 글자
크기로 낸다 — HelperText `font-size-xs`, Label `font-size-sm`.

### 3-2. 공유 치수 토큰

| 토큰 | 값 | 비고 |
| --- | --- | --- |
| `--uikit-icon-size-{xs,sm,md,lg}` | 12 / 14 / 16 / 20px | Button의 `--uikit-button-icon-size-*`를 이 스케일로 흡수할지는 §6 결정 항목 |
| `--uikit-line-height-none` | 1 | Badge/Tag/Kbd처럼 높이를 토큰이 잡는 것들 |

### 3-3. 컴포넌트 토큰

| 컴포넌트 | 토큰 | sm / md / lg |
| --- | --- | --- |
| Checkbox | `--uikit-checkbox-size-*` | 14 / 16 / 20px |
| Radio | `--uikit-radio-size-*` | 14 / 16 / 20px |
| Switch | `--uikit-switch-width-*` | 28 / 36 / 44px |
| Switch | `--uikit-switch-height-*` | 16 / 20 / 24px |
| Switch | `--uikit-switch-thumb-inset` | 2px |
| Badge / Tag | `--uikit-badge-height-*` | 18 / 22 / 26px |
| Avatar | `--uikit-avatar-size-{xs..xl}` | 24 / 32 / 40 / 48 / 64px |
| Spinner | `--uikit-spinner-size-*` | 14 / 16 / 20px |
| Spinner | `--uikit-spinner-border` | 2px (Button 내부 스피너와 동일 — 2px 유지 확정) |
| ProgressBar | `--uikit-progress-height-*` | 4 / 6 / 8px |
| Skeleton | `--uikit-skeleton-duration` | 1200ms |
| Input / Textarea | 높이는 기존 `--uikit-control-height-*` 재사용 | — |

Input이 자기 높이 토큰을 새로 갖지 않는 이유: "3가지 크기를 height로 구분한다"는
원 요구가 컨트롤 전체에 걸린 규칙이라, Button과 Input의 높이가 갈리면 나란히 놓았을 때
어긋난다. 같은 사다리를 공유한다.

---

## 4. 컴포넌트별 변수화 제안

`variant` 열이 비어 있으면 변형 없이 하나의 모양만 갖는다는 뜻이다.
`size`가 `—`면 크기 축을 열지 않는다.

### 4-1. Action

| 컴포넌트 | variant | size | colorScheme | 그 외 props | 상태 |
| --- | --- | --- | --- | --- | --- |
| IconButton | solid / outline / ghost | sm md lg | ✓(Button 상속) | `aria-label`(필수), `isLoading`, `isRound` | hover, active, focus-visible, disabled, loading |
| Link | inline / standalone | — | ✓ | `isExternal`(자동 아이콘 + `rel`), `underline`(always/hover/none) | hover, active, focus-visible, visited |

IconButton은 정사각이므로 Button의 `min-width`를 쓰지 않고 `width = height`로 고정한다.

### 4-2. Form

| 컴포넌트 | variant | size | colorScheme | 그 외 props | 상태 |
| --- | --- | --- | --- | --- | --- |
| Input | outline / filled | sm md lg | — | `isInvalid`, `isDisabled`, `isReadOnly`, `startSlot`, `endSlot`, `fullWidth` | focus-visible, invalid, disabled, readonly, placeholder |
| Textarea | outline / filled | sm md lg | — | Input과 동일 + `rows`, `resize`(none/vertical/both), `autoResize` | Input과 동일 |
| Label | — | sm md lg | — | `htmlFor`, `isRequired`(표식) | disabled(폼 컨트롤 따라감) |
| HelperText | — | — | — | — | — |
| ErrorMessage | — | — | — | `role="alert"` 고정 | — |
| Checkbox | — | sm md lg | ✓ | `checked`/`defaultChecked`, `indeterminate`, `isInvalid`, `labelPlacement` | hover, focus-visible, checked, indeterminate, disabled, invalid |
| Radio | — | sm md lg | ✓ | `checked`/`defaultChecked`, `value`, `isInvalid` | Checkbox와 동일 |
| Switch | — | sm md lg | ✓ | `checked`/`defaultChecked`, `labelPlacement` | hover, focus-visible, checked, disabled |

**`asChild`를 갖지 않는다** (2026-08-07 결정). Foundation의 "다형성은 `as`가 아니라
`asChild`로 통일한다"는 규약은 *다형성이 필요할 때 무엇을 쓰는가*를 정한 것이지 모든
컴포넌트가 `asChild`를 가져야 한다는 뜻이 아니다. 이 8개는 구조적으로 불가능하거나
해롭다:

- Checkbox / Radio / Switch는 숨긴 native input + 보이는 면 + 라벨을 형제로 렌더한다.
  `Slot`은 자식 하나를 `cloneElement`하는 물건이라 복제할 대상 자체가 없다.
- Input / Textarea에서 `asChild`가 겨냥할 수 있는 건 래퍼(ref 계약이 깨진다) 아니면
  native 엘리먼트(`startSlot`/`endSlot`이 깨진다)뿐이고, 태그를 바꾸면 폼 전송과
  `textbox` role이 함께 사라진다.
- Label / HelperText / ErrorMessage는 §4-2 표에 없으므로 마찬가지로 갖지 않는다.

`asChild`를 갖는 것은 §4 표에 명시된 것뿐이다 — Icon(전용), VisuallyHidden,
Link(Next.js `<Link>` 래핑이 실제 수요다), 그리고 Badge.

**Badge 추가 근거** (2026-08-07). `<Badge asChild><a href="/tag/react">`처럼 클릭
가능한 배지는 실제 수요다. Text·Code·Kbd도 구조적으로는 가능하지만 바꿀 이유가
마땅치 않아 열지 않는다 — npm 공개 배포라 한번 내보낸 API는 영원히 지원해야 하고,
나중에 더하는 건 비파괴적이지만 빼는 건 파괴적 변경이다.

**Heading은 명시적으로 제외한다.** `asChild`를 주면 렌더되는 태그가 소비자 것이
되는데 `role="heading"`도 `aria-level`도 붙지 않아, `<Heading level={2} asChild><div>`가
heading 의미를 통째로 잃는다. `level`이 폰트 크기 조회용 키로 전락하는 것이고, 이는
아래에서 `level`과 `size`를 분리한 이유("붙여두면 접근성을 깨뜨린다")를 그대로
되풀이하는 것이다.

**`disabled`와 `isDisabled`를 둘 다 받는다** (2026-08-08 결정). 처음엔 Input/Textarea가
native `disabled`/`readOnly`를 `Omit`하고 `isDisabled`/`isReadOnly`만 노출했는데,
같은 폼에 놓이는 Checkbox/Radio/Switch/Button은 native `disabled`를 쓴다. 소비자가
컴포넌트마다 어느 이름인지 외워야 하고, `<Input {...fieldProps} />`처럼 react-hook-form이나
Formik의 필드 props를 펼치면 컴파일이 깨진다. native를 `Omit`하지 않고 `isDisabled`를
별칭으로 남겨 `isDisabled ?? disabled`로 해석한다.

**제어/비제어**: 셋 다 지원한다. `checked`가 넘어오면 제어, 없으면 내부 상태.
React 기본 관례라 별도 결정 항목으로 올리지 않는다.

**`startSlot` / `endSlot`**: Input 안에 아이콘·단위·버튼을 넣는 자리. SearchInput,
PasswordInput(Tier 3)이 전부 이 위에 올라가므로 지금 열어둔다.

**Label·HelperText·ErrorMessage를 지금 만드는 이유**: FormField(Tier 3)가 이 셋을
조합할 뿐 새로 만들지 않는다. 지금은 소비자가 `htmlFor` / `aria-describedby`를 직접
연결하고, FormField가 그 배선을 자동화한다.

### 4-3. 표시

| 컴포넌트 | variant | size | colorScheme | 그 외 props | 상태 |
| --- | --- | --- | --- | --- | --- |
| Text | — | xs sm md lg xl | — | `weight`, `tone`(default/muted), `align`, `truncate`(줄 수), `mono` | — |
| Heading | — | (level에서 파생, 재정의 가능) | — | `level`(1–6, 시맨틱), `size`, `weight`, `truncate` | — |
| Badge | solid / subtle / outline | sm md lg | ✓ | `isRound`, `asChild` | — |
| Tag | solid / subtle / outline | sm md lg | ✓ | `onRemove`(있으면 X 버튼), `isRound` | hover(제거 가능할 때), disabled |
| Avatar | — | xs sm md lg xl | — | `src`, `name`(이니셜 폴백), `isRound`, `fallback` | 이미지 로드 실패 |
| Icon | — | xs sm md lg | — | `asChild` 전용 — svg를 받아 크기·`currentColor`만 통일 | — |
| Code | inline / block | — | — | `mono` 고정 | — |
| Kbd | — | sm md | — | — | — |

**Heading의 `level`과 `size` 분리**: `level`은 문서 구조(`h1`~`h6`), `size`는 시각
크기다. 붙여두면 "h2인데 작게 보여야 하는" 흔한 요구에서 접근성을 깨뜨린다.
`size`를 안 주면 `level`에서 파생한다.

**Badge와 Tag를 나누는 이유**: Badge는 읽기 전용 상태 표식, Tag는 제거 가능한
사용자 데이터다. `onRemove` 하나 때문에 갈라 놓으면 Tag만 버튼을 품고 Badge는
순수 `<span>`으로 남는다.

### 4-4. 상태

| 컴포넌트 | variant | size | colorScheme | 그 외 props | 상태 |
| --- | --- | --- | --- | --- | --- |
| Spinner | — | sm md lg | ✓ | `aria-label`(기본 "Loading") | reduced-motion |
| ProgressBar | — | sm md lg | ✓ | `value`(없으면 indeterminate), `max`, `aria-label`(필수), `showValue` | indeterminate, reduced-motion |
| Skeleton | text / circle / rect | — | — | `width`, `height`, `lines`(text일 때) | reduced-motion(애니메이션 정지) |
| Divider | solid / dashed | — | — | `orientation`, `label`(가운데 텍스트) | — |

**ProgressBar의 `label`을 필수로 올린다** (2026-08-07 결정). 처음엔 선택으로 뒀는데,
`role="progressbar"`는 ARIA에서 Accessible Name Required로 지정된 롤이라 이름이 없으면
규격 위반이다. `<ProgressBar value={50} />`이라는 가장 흔한 사용이 곧 axe
`aria-progressbar-name` 위반(WCAG 4.1.2)이 되므로, 타입 레벨에서 막는다. IconButton의
`aria-label`을 필수로 만든 것과 같은 판단이다 — 잊으면 컴파일이 실패해야 한다.

**Spinner와 ProgressBar는 `label`이 아니라 `aria-label`을 받는다** (2026-08-08 결정).
`label`이 저장소 안에서 세 가지 뜻으로 쓰이고 있었다 — Spinner·ProgressBar에서는 화면에
안 보이는 접근성 이름, Divider에서는 화면에 렌더되는 `ReactNode`. `<ProgressBar
label="Uploading…" />`가 화면에 아무것도 안 그리는 걸 쓰는 사람이 알 방법이 없다.
IconButton이 이미 `aria-label`을 타입 레벨에서 필수로 만드는 방식으로 같은 문제를
풀었으므로 그 답을 따른다. `label`은 Divider의 "화면에 보이는 것"으로 의미가 통일된다.

**Spinner를 Button에서 추출한다**: 지금 `Button.module.css`의 `.spinner`는 비공개다.
공개 Spinner를 만들되 Button은 계속 자기 CSS를 쓴다 — Button이 Spinner를 import하면
Tier 1 내부 의존이 생겨 "컴포넌트끼리 import하지 않는다" 규약이 깨진다. 테두리 2px과
`--uikit-duration-spin`을 공유해 시각적으로만 일치시킨다.

### 4-5. 유틸

| 컴포넌트 | props | 비고 |
| --- | --- | --- |
| Image | `src`, `alt`, `fit`, `fallback`, `loading`(기본 lazy) | 로드 실패 시 fallback |
| AspectRatio | `ratio`(기본 16/9) | `aspect-ratio` CSS 단독 사용 |
| VisuallyHidden | `asChild` | 스타일만, DOM 없음에 가깝게 |

---

## 5. 반응형 / 크기 규약

원 요구 그대로 유지한다.

- 크기 3단계는 **height로 구분**한다. Input/Textarea/IconButton은 `--uikit-control-height-*`를 공유
- `max-width`는 부모 채움(`width: 100%`) — `fullWidth`가 켜졌을 때만
- **`min-width`는 물어보고 정한다.** 이 배치에서 `min-width`가 필요한 건 Input, Textarea 둘뿐이다 (§6-3)
- Storybook 쇼케이스에서는 검토를 위해 480px 고정

---

## 6. 결정된 항목 (2026-08-07)

### 6-1. Button 아이콘 토큰 — **분리 유지**

`--uikit-button-icon-size-*`는 그대로 두고 `--uikit-icon-size-*`를 별도로 만든다.
값이 같아도 의미가 다르다. 실제로 직전 사이클에서 Button 아이콘만 2px 줄인 전례가
있어(`fa146b2`), 한쪽만 조정하는 일이 생긴다는 게 확인됐다.

### 6-2. Input / Textarea variant — **outline + filled 둘 다**

배경이 있는 면(다크 카드 등) 위에서 outline은 경계가 묻힌다.

### 6-3. Input / Textarea `min-width` — **없음**

부모가 결정한다. Button과 달리 Input은 가로로 늘어나는 게 정상 사용이라, 하한을
박으면 좁은 그리드 칸·사이드바에서 삐져나오는 쪽이 더 위험하다. `fullWidth`로
`width: 100%`만 열어둔다.

### 6-4. Text `truncate` — **숫자 prop 하나**

`truncate={1}`은 한 줄, `truncate={2}`는 두 줄. 내부는 `-webkit-line-clamp` 하나로
처리한다. 같은 일을 하는 prop을 둘로 나누지 않는다.

### 6-5. Skeleton 시머 — **좌→우 흐름**

`background-position` 애니메이션. `prefers-reduced-motion`에서는 정지한 단색 면으로
떨어뜨린다.

---

## 7. 진행 방식

`composeRefs` 수정(Task 0) → 토큰 확정(Task 1) → 컴포넌트 25개를 성격별 4묶음으로
병렬 디스패치 → 묶음별 리뷰 → 전체 브랜치 리뷰.

토큰이 확정되기 전에는 컴포넌트를 열지 않는다. 25개가 동시에 같은 토큰을 참조하므로
중간에 이름이 바뀌면 전부 다시 만져야 한다.

브랜치는 `feat/tier1-primitives` 하나, PR도 하나로 간다.
