# Tier 1 Primitives Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tier 1의 순수 element 25개를 한 브랜치에서 완성한다. 컴포넌트별 API와 상태는 `docs/superpowers/specs/2026-08-07-tier1-primitives.md` §4에 확정돼 있고, 이 계획은 **실행 순서와 검증**만 정한다.

**Architecture:** Foundation 사이클에서 확립한 구조를 그대로 확장한다. 새 컴포넌트는 서로를 import하지 않고, 각자 토큰과 스킴 슬롯만 참조한다. 병렬 실행이 가능한 이유가 여기 있다 — 25개가 공유하는 건 `tokens.css`/`semantic.css`뿐이므로, 그 둘만 먼저 확정하면 나머지는 서로를 모른 채 동시에 만들 수 있다.

**Tech Stack:** 변경 없음. React 18+ (peer), TypeScript 6.0.3(고정), Vite library mode, CSS Modules, Vitest + Testing Library, Storybook

## Global Constraints

Foundation 계획(`2026-08-05-foundation-and-button.md`)의 Global Constraints를 전부 상속한다. 이 사이클에서 추가되는 것만 적는다.

- **컴포넌트끼리 import하지 않는다.** Tier 1 내부에서 서로를 참조하면 병렬 실행이 깨지고, 스펙의 "Tier 3부터만 하위 방향 import" 규약도 어긋난다. Button 내부 스피너와 공개 Spinner는 코드가 아니라 **토큰을 공유**해 시각적으로 일치시킨다.
- **`:where()` 특이도 규약을 어기면 리뷰에서 반려한다.** `.x[data-size='md']`는 (0,2,0)이라 소비자 클래스가 항상 진다. `.x:where([data-size='md'])`로 쓴다. Foundation 사이클에서 이걸 놓쳐 전체 재작업이 났다.
- **검증은 `pnpm test`가 아니라 `pnpm build`까지 돌려야 끝난다.** Vitest는 esbuild라 타입을 보지 않는다. 지난 사이클에서 `tsc --noEmit` 에러 5개가 테스트를 통과한 채 넘어왔다.
- 컴포넌트 스타일시트마다 `:where(.x) { font-family: var(--uikit-font-family, inherit) }`를 넣는다. 강제 장치가 없으므로 리뷰 체크 항목이다.
- 새 컴포넌트 토큰은 전부 `tokens.css`의 `:where(:root)`에 올린다. 컴포넌트 CSS에 리터럴 치수를 두지 않는다.

## 스킴 슬롯 매핑

colorScheme을 가진 8개가 어떤 슬롯을 읽는지 여기서 못 박는다. 각 컴포넌트가 알아서 고르면 여덟 갈래로 갈라진다.

| 컴포넌트 | 읽는 슬롯 |
|---|---|
| Link | 글자 `--uikit-scheme-ghost-fg` |
| Checkbox / Radio | 체크된 면 `--uikit-scheme-solid-bg`, 체크 표시 `--uikit-scheme-solid-fg`, 미체크 테두리 `--uikit-color-border-strong`, 포커스 `--uikit-scheme-focus-ring` |
| Switch | 켜진 트랙 `--uikit-scheme-solid-bg`, 꺼진 트랙 `--uikit-color-border-strong`, thumb `--uikit-color-bg` |
| Badge / Tag | solid → `solid-*`, subtle → `subtle-*`, outline → `outline-*` (Button과 동일) |
| Spinner | `--uikit-scheme-ghost-fg` — 페이지 배경 위에 놓이므로 solid 면 색이 아니라 텍스트급 대비가 필요하다 |
| ProgressBar | 채움 `--uikit-scheme-solid-bg`, 트랙 `--uikit-color-border` |

## danger 시맨틱 별칭이 필요한 이유

Global Constraints는 "컴포넌트가 팔레트 변수를 직접 참조하지 않는다"고 못 박는데, ErrorMessage와 Input/Textarea의 `isInvalid` 상태는 **colorScheme이 없으면서 danger 색이 필요하다**. 지금 `semantic.css`에는 danger 계열 별칭이 없어서 `--uikit-color-danger-700`을 직접 읽는 수밖에 없고, 그러면 제약 위반이다.

Task 1에서 별칭을 추가해 막는다. `--uikit-color-focus-ring`을 지금 추가하는 것과 같은 성격의 결정이다.

## File Structure

| 경로 | 변경 |
|---|---|
| `src/utils/Slot.tsx` | `composeRefs` 메모이제이션 (Task 0) |
| `src/styles/semantic.css` | `focus-ring`, `input-bg`, `skeleton*`, danger 별칭 3종 추가 |
| `src/styles/tokens.css` | 아이콘 스케일 + 컴포넌트 토큰 12종 추가 |
| `src/types.ts` | `TextSize`, `AvatarSize`, `IconSize`, `Tone` 추가 |
| `src/components/<Name>/` | 25개 × 5파일 (구현·스타일·테스트·스토리·배럴) |
| `src/index.ts` | 25개 배럴 재export |
| `.storybook/` | 쇼케이스에 신규 컴포넌트 편입 |

---

### Task 0: `composeRefs` 메모이제이션

**Files:** Modify `src/utils/Slot.tsx`, `src/utils/Slot.test.tsx`

**Interfaces:**
- Consumes: 없음
- Produces: `Slot`이 같은 ref 입력에 대해 렌더 간 동일한 콜백 참조를 유지한다.

`follow-ups.md`의 "Tier 1 두 번째 컴포넌트 전에 처리" 항목. 25개가 전부 `asChild`를 타므로 이 배치의 선결 조건이다.

- [ ] **Step 1: `isValidElement` 조기 반환을 훅 뒤로 옮긴다**

현재 구조는 조기 반환이 훅보다 앞에 있어 `useCallback`을 넣을 수 없다. 훅을 최상단으로 올리고 조기 반환을 그 뒤로 내린다. 훅 호출 순서가 렌더마다 같아야 한다는 규칙이 이유다.

- [ ] **Step 2: `composeRefs` 결과를 `useCallback`으로 메모이즈한다**

의존성은 slot의 ref와 child의 ref 두 개다. React 19 cleanup 합성 로직은 그대로 둔다.

- [ ] **Step 3: 리렌더 시 ref가 detach/reattach되지 않는지 테스트로 고정한다**

부모를 두 번 렌더하고 ref 콜백 호출 횟수가 늘지 않는 것을 확인한다. cleanup을 반환하는 ref 콜백으로 검증해야 회귀를 잡는다.

- [ ] **Step 4: `pnpm test && pnpm build` 통과**

---

### Task 1: 토큰 확정

**Files:** Modify `src/styles/semantic.css`, `src/styles/tokens.css`, `src/types.ts`

**Interfaces:**
- Consumes: Task 0 없음(독립)
- Produces: 스펙 §3의 토큰 전부. 이후 모든 컴포넌트 태스크가 이 이름을 참조한다.

**이 태스크가 끝나기 전에는 컴포넌트를 열지 않는다.** 25개가 동시에 같은 토큰을 참조하므로 중간에 이름이 바뀌면 전부 다시 만져야 한다.

- [ ] **Step 1: `semantic.css`에 시맨틱 토큰 5종 추가**

`--uikit-color-focus-ring`(light primary-500 / dark primary-400), `--uikit-color-input-bg`(#ffffff / gray-800), `--uikit-color-skeleton`(gray-200 / gray-700), `--uikit-color-skeleton-shine`(gray-100 / gray-600).

danger 별칭 3종도 함께 추가한다 — `--uikit-color-danger-fg`(light danger-700 / dark danger-300), `--uikit-color-danger-border`(light danger-500 / dark danger-400), `--uikit-color-danger-ring`(light danger-500 / dark danger-400). ErrorMessage와 Input/Textarea의 `isInvalid`가 colorScheme 없이 danger 색을 써야 하는데, 별칭이 없으면 팔레트를 직접 읽게 되어 Global Constraints를 위반한다.

라이트에서 `danger-700`, 다크에서 `danger-300`을 고른 근거는 schemes.css의 다크 재정의 주석과 같다 — 라이트 700은 흰 배경 대비 4.5:1을 넘지만 다크 배경(gray-900)에서는 2.5~2.8:1로 떨어져 밝은 쪽으로 뒤집어야 한다. 테두리·링은 비텍스트 UI라 3:1이면 되므로 한 단계 채도 높은 500/400을 쓴다.

`focus-ring`을 지금 추가하는 근거를 파일 주석으로 남긴다 — Foundation 스펙이 "colorScheme 없는 컴포넌트가 나오면 그때 추가한다"고 미뤄둔 것이고, Input/Textarea가 그 경우다. 스킴을 가진 컴포넌트는 계속 `--uikit-scheme-focus-ring`을 읽는다는 것도 함께 적는다.

- [ ] **Step 2: `tokens.css`에 아이콘 스케일과 컴포넌트 토큰 추가**

`--uikit-icon-size-{xs,sm,md,lg}` = 12/14/16/20px. `--uikit-line-height-none: 1`. 스펙 §3-3 표의 컴포넌트 토큰 12종.

`--uikit-button-icon-size-*`는 **건드리지 않는다** — 분리 유지로 결정됐다.

- [ ] **Step 3: `types.ts`에 공통 타입 추가**

`TextSize = 'xs'|'sm'|'md'|'lg'|'xl'`, `AvatarSize = 'xs'|'sm'|'md'|'lg'|'xl'`, `IconSize = 'xs'|'sm'|'md'|'lg'`, `Tone = 'default'|'muted'`. subtle 단계는 없다 — fg-subtle이 AA를 통과할 수 없어 삭제됐다. 기존 `Size`, `ColorScheme`, `Variant`는 그대로.

- [ ] **Step 4: 토큰 플레이그라운드에 신규 토큰 반영**

`.storybook/TokenPlayground.stories.tsx`가 새 토큰도 조절 대상으로 잡는지 확인한다.

- [ ] **Step 5: `pnpm build` 통과**

---

### Task 2–5: 컴포넌트 4묶음 (Task 1 완료 후 병렬)

네 묶음은 서로를 참조하지 않으므로 동시에 진행한다. 각 묶음은 **묶음 단위로 리뷰**한다.

각 컴포넌트는 폴더 하나에 5파일 고정: `<Name>.tsx`, `<Name>.module.css`, `<Name>.test.tsx`, `<Name>.stories.tsx`, `index.ts`. API·variant·size·상태는 스펙 §4 표를 그대로 따른다.

모든 묶음에 공통으로 적용되는 완료 조건:

- `forwardRef` + `...rest` 스프레드
- `asChild`는 **스펙 §4 표에 적힌 컴포넌트만** 갖는다. 전 컴포넌트 필수가 아니다 — 아래 참조
- 상태는 `data-*` 속성으로 노출 (`data-size`, `data-variant`, `data-disabled`, `data-invalid`, `data-checked`)
- `.x` 뒤 조건은 전부 `:where()`
- `:where(.x) { font-family: ... }` 한 줄
- 스토리에 default / 전체 size / 전체 variant / 전체 상태가 다 있어야 한다
- `pnpm test && pnpm build` 통과

#### Task 2 — 폼 컨트롤 (5개)

Input, Textarea, Checkbox, Radio, Switch

- [ ] Input — outline/filled, `startSlot`/`endSlot`, `min-width` 없음, 높이는 `--uikit-control-height-*`
- [ ] Textarea — Input과 같은 축 + `rows`, `resize`, `autoResize`
- [ ] Checkbox — `indeterminate` 포함, colorScheme ✓
- [ ] Radio — colorScheme ✓
- [ ] Switch — colorScheme ✓, thumb은 `--uikit-switch-thumb-inset`

제어/비제어 둘 다 지원한다. `checked`가 넘어오면 제어, 없으면 내부 상태. 네이티브 input을 시각적으로 숨기고(`VisuallyHidden` 컴포넌트를 import하지 말고 각자 CSS로) 커스텀 면을 그리되, 포커스는 네이티브 input이 받고 `:focus-visible` 스타일은 형제 선택자로 면에 옮긴다.

#### Task 3 — 폼 보조 + 액션 (5개)

Label, HelperText, ErrorMessage, IconButton, Link

- [ ] Label — `htmlFor`, `isRequired` 표식
- [ ] HelperText — `--uikit-color-fg-muted` + `font-size-xs`. 라벨과의 구분은 색이 아니라 크기로 낸다
- [ ] ErrorMessage — `role="alert"` 고정, danger 스킴 슬롯이 아니라 danger 시맨틱 색을 직접 쓴다(스킴 없음)
- [ ] IconButton — Button 스킴 상속, `width = height` 정사각, `aria-label` 필수(타입 레벨에서 강제)
- [ ] Link — inline/standalone, `isExternal`(아이콘 + `rel="noopener noreferrer"`), `underline`

IconButton이 Button의 CSS를 import하지 않는다는 점에 주의한다. 같은 토큰을 참조해 같은 모양을 낸다.

#### Task 4 — 표시 (8개)

Text, Heading, Badge, Tag, Avatar, Icon, Code, Kbd

- [ ] Text — `size`(TextSize), `weight`, `tone`, `align`, `truncate`(숫자), `mono`
- [ ] Heading — `level`(1–6 시맨틱)과 `size`(시각) 분리, `size` 미지정 시 `level`에서 파생
- [ ] Badge — solid/subtle/outline, colorScheme ✓, 읽기 전용
- [ ] Tag — Badge와 같은 축 + `onRemove`(있을 때만 X 버튼), colorScheme ✓
- [ ] Avatar — `src`, `name` 이니셜 폴백, 로드 실패 처리
- [ ] Icon — `asChild` 전용. svg를 받아 크기와 `currentColor`만 통일
- [ ] Code — inline/block
- [ ] Kbd — sm/md

`truncate`는 `-webkit-line-clamp` 하나로 처리한다. `truncate={1}`도 같은 경로를 탄다.

#### Task 5 — 상태 + 유틸 (7개)

Spinner, ProgressBar, Skeleton, Divider, Image, AspectRatio, VisuallyHidden

- [ ] Spinner — colorScheme ✓, `aria-label` 기본 "Loading", 테두리 2px
- [ ] ProgressBar — `value` 없으면 indeterminate, colorScheme ✓
- [ ] Skeleton — text/circle/rect, 좌→우 시머, reduced-motion에서 정지
- [ ] Divider — solid/dashed, `orientation`, `label`(가운데 텍스트)
- [ ] Image — `fit`, `fallback`, `loading` 기본 lazy
- [ ] AspectRatio — `ratio` 기본 16/9
- [ ] VisuallyHidden — `asChild`

Spinner의 회전은 `--uikit-duration-spin`을 쓴다. 이 토큰은 reduced-motion에서 0.01ms가 아니라 1.5s로 떨어지도록 이미 예외 처리돼 있다 — 0으로 만들면 스피너가 정지해 로딩 중인지 알 수 없기 때문이다.

---

### Task 6: 배럴과 Storybook 쇼케이스

**Files:** Modify `src/index.ts`, `.storybook/*`

- [ ] **Step 1: `src/index.ts`에 25개 재export**

컴포넌트와 props 타입을 함께 내보낸다. `vite.config.ts`의 glob 다중 진입점이 새 폴더를 자동으로 잡는지 확인한다.

- [ ] **Step 2: Storybook 쇼케이스 정리**

Primitives 아래에 그룹을 나눈다. Foundation 페이지의 토큰 시각화에 신규 토큰을 추가한다.

- [ ] **Step 3: 480px 데코레이터가 신규 컴포넌트에도 걸리는지 확인**

- [ ] **Step 4: `pnpm build` 산출물 확인** — `dist/components/<Name>/` 25개와 각 CSS가 생성되고, 안 쓴 컴포넌트가 트리셰이킹되는지 확인한다.

---

### Task 7: 전체 브랜치 리뷰

- [ ] `:where()` 특이도 위반 스캔 — `.x[data-`로 시작하는 셀렉터가 남아 있는지 grep
- [ ] `font-family` `:where()` 선언이 25개 스타일시트에 다 있는지 확인
- [ ] 컴포넌트 간 import가 없는지 확인 — `src/components/*/` 내부에서 다른 컴포넌트를 import하는 줄 grep
- [ ] 컴포넌트 CSS의 리터럴 치수 스캔 (1~2px 장식 상수 예외)
- [ ] 다크/라이트 양쪽에서 대비 확인 — 특히 `input-bg` 위의 placeholder와 danger 별칭
- [ ] `pnpm test && pnpm build` 최종 통과
- [ ] `follow-ups.md`에 이월 항목 기록

## 이 사이클에서 하지 않는 것

- ButtonGroup, CopyButton, Portal — 조합/동작 성격이라 별도 사이클
- FormField의 `htmlFor` / `aria-describedby` 자동 배선 — Tier 3
- `Slot`/`cx` 공개 export 결정 — `follow-ups.md`에 남아 있는 미결
- `ElementType` 캐스트 대안 검토 — 25개가 같은 패턴을 쓰므로 이 사이클 안에서 바꾸면 범위가 폭발한다. 리뷰에서 대안을 찾으면 다음 사이클
