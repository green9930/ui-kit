# 치수 재조정 + FormField — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 실물 검토 후 나온 치수 조정을 반영하고, `FormField`를 Tier 3에서 앞당겨 만든다. 사양은 `docs/superpowers/specs/2026-08-08-sizing-and-formfield.md`에 확정돼 있고 이 계획은 실행 순서와 검증만 정한다.

**Architecture:** 변경 없음. Tier 1 사이클에서 확립한 구조를 그대로 쓴다. 다만 `FormField`는 이 저장소의 **첫 Tier 3 컴포넌트**이므로, "하위 Tier 방향으로만 import한다"는 규약이 처음으로 실제 코드에 적용된다.

## Global Constraints

Tier 1 계획(`2026-08-07-tier1-primitives.md`)의 Global Constraints를 전부 상속한다. 이번에 달라지는 것만 적는다.

- **컴포넌트끼리 import하지 않는다 — 단, Tier 3는 예외다.** `FormField`는 Label, HelperText, ErrorMessage를 import한다. 이것이 허용된 유일한 방향이고, 반대 방향(Tier 1이 Tier 3를 참조)은 여전히 금지다.
- `:where()` 특이도 규약, `font-family` 한 줄, 하드코딩 금지, 팔레트 직접 참조 금지는 그대로.
- 검증은 `pnpm test`가 아니라 `pnpm build`까지 돌려야 끝난다.
- jsdom: 실제 특이도 캐스케이드를 돌린다. `getComputedStyle`은 **진짜 롱핸드에만** 단언한다 — `var()`를 담은 숏핸드(`border`, `margin`, `padding`, `border-width`, `outline`, `animation`, `background`, `font`)는 확장하지 못한다. 포인터 상태가 없어 `:hover`/`:active`/`:visited`는 검증 불가.
- 금지된 테스트 기법: CSS 소스 문자열 정규식 매칭, 손으로 다시 적은 셀렉터를 `Element.matches()`에 넣기. 둘 다 이 저장소에서 한 번씩 삭제됐다.

---

### Task 1: 치수 토큰과 여백 조정

**Files:** Modify `src/styles/tokens.css`, `src/components/Button/Button.module.css`, `src/components/Input/Input.module.css`, `src/components/Textarea/Textarea.module.css`

**Interfaces:**
- Consumes: 없음
- Produces: 스펙 §1의 토큰 값 전부. Task 3(FormField)이 이 위에 올라간다.

- [ ] **Step 1: `tokens.css`의 값 교체**

스펙 §1-1과 §1-3의 표를 그대로 반영한다. 컨트롤 높이는 `rem`을 유지한다(30/36/42px = 1.875/2.25/2.625rem).

- [ ] **Step 2: 좌우 여백을 sm 8px, md/lg 12px로**

Button, Input, Textarea 세 곳. `--uikit-space-2` / `--uikit-space-3` / `--uikit-space-3`.
Button의 `link` variant(`--uikit-space-1`)와 IconButton(`padding-inline: 0`)은 건드리지 않는다.

- [ ] **Step 3: 값을 고정하는 기존 테스트를 갱신한다**

토큰 **이름**을 단언하는 테스트는 그대로 통과해야 한다(참조가 안 바뀌므로). 값을 직접 단언하는 곳이 있다면 그것만 고친다. 어느 쪽인지 확인하고 보고한다.

- [ ] **Step 4: IconButton이 자동으로 따라오는지 확인한다**

`width = height = --uikit-control-height-*`이므로 코드 변경 없이 30/36/42px가 되고 1:1이 유지돼야 한다. 테스트로 고정한다.

- [ ] **Step 5: `pnpm test && pnpm build` 통과**

---

### Task 2: Input / Textarea 포커스 표시

**Files:** Modify `src/components/Input/Input.module.css`, `src/components/Textarea/Textarea.module.css`, 해당 테스트

**Interfaces:**
- Consumes: Task 1의 토큰
- Produces: 포커스 시 레이아웃이 흔들리지 않는 테두리+링 표시

- [ ] **Step 1: `outline`을 걷어내고 테두리 색 + 링으로 교체**

스펙 §2의 규칙을 따른다. `box-shadow`는 레이아웃을 차지하지 않으므로 컨트롤 높이가 변하지 않는다 — 이것이 테두리 두께를 바꾸는 대신 링을 쓰는 이유다.

- [ ] **Step 2: `isInvalid` 상태의 포커스는 danger 링을 쓴다**

`--uikit-color-danger-ring`. 기존 `outline-color` 재정의를 대체한다.

- [ ] **Step 3: 포커스로 컨트롤 높이가 변하지 않는지 테스트로 고정**

- [ ] **Step 4: `pnpm test && pnpm build` 통과**

---

### Task 3: FormField

**Files:** Create `src/components/FormField/` (5파일), Modify `src/index.ts`

**Interfaces:**
- Consumes: Task 1·2 완료 상태의 Input/Textarea, 그리고 Label / HelperText / ErrorMessage
- Produces: `FormField`와 `FormFieldProps`가 공개 API에 추가된다

이 저장소의 **첫 Tier 3 컴포넌트**다. 하위 Tier import가 처음으로 실제로 일어난다.

- [ ] **Step 1: API를 스펙 §3 표대로 구현**

`label`, `hideLabel`, `helperText`, `errorMessage`, `isRequired`, `isInvalid`, `size`, `children`.

- [ ] **Step 2: `useId` 기반 배선**

`id` / `aria-describedby` / `aria-invalid` / `required`를 `cloneElement`로 자식 컨트롤에 주입한다. **소비자가 직접 넘긴 값이 이긴다** — 주입은 빈 자리를 채우는 것이다. 단 `aria-describedby`만 공백으로 병합한다(IDREF 목록이라 덮어쓰면 소비자 설명이 사라진다).

- [ ] **Step 3: `errorMessage`가 있으면 `helperText`를 렌더하지 않는다**

둘 다 `aria-describedby`에 넣으면 스크린리더가 도움말과 에러를 연달아 읽어 지금 상황이 흐려진다.

- [ ] **Step 4: `hideLabel`은 시각적으로만 숨긴다**

접근성 트리에 남아야 한다. `display: none` / `visibility: hidden`은 쓰지 않는다. VisuallyHidden 컴포넌트를 import하지 말고 CSS로 직접 처리한다 — Tier 3가 Tier 1을 import하는 것은 허용되지만, 스타일 한 줄 때문에 의존을 늘릴 이유가 없다.

- [ ] **Step 5: 자식이 컨트롤 하나가 아닐 때의 동작을 정한다**

여러 개거나 엘리먼트가 아닐 때 조용히 삼키지 않는다. 무엇을 선택했는지 보고한다.

- [ ] **Step 6: 배럴에 추가하고 Storybook에 편입**

`src/index.ts`. Storybook 그룹은 Tier 3이므로 `Primitives/` 아래가 아니다 — 어디에 둘지 정하고 보고한다.

- [ ] **Step 7: `pnpm test && pnpm build` 통과**

---

### Task 4: 전체 리뷰

- [ ] 치수 변경이 Button / IconButton / Input / Textarea에서 일관되게 적용됐는지
- [ ] Switch의 새 사다리에서 thumb과 이동 거리가 어긋나지 않는지 (thumb 10/12/14, 이동 12/14/16)
- [ ] FormField가 Tier 1을 역참조하지 않는지, Tier 1 어느 것도 FormField를 참조하지 않는지
- [ ] `--uikit-color-focus-ring`이 여전히 읽히는지 (용도만 바뀌었다)
- [ ] `pnpm test && pnpm build` 최종 통과

## 이 사이클에서 하지 않는 것

- 라벨 위/옆 레이아웃 전환 — 지금은 위 고정
- CheckboxGroup / RadioGroup — Tier 3의 별도 컴포넌트
- `--uikit-button-min-width-*` 조정 — 높이가 바뀌어도 최소 너비 요구는 그대로다
