# 표면 계열 (Card / Alert) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 라이브러리에 표면을 그리는 컴포넌트를 만든다. 사양은 `docs/superpowers/specs/2026-08-13-surface-card-alert.md`에 확정돼 있고 이 계획은 실행 순서와 검증만 정한다.

**Architecture:** 구조 변경 없음. Tier 2에서 쓴 구조를 그대로 쓴다. Card 계열 4개는 이 저장소에서 **처음으로 서로를 아는 컴포넌트군**이지만 코드 의존은 없다 — 하위 3개는 Card를 import하지 않고, CSS도 각자 자기 모듈만 쓴다. 시각적 계약(구분선이 카드 테두리와 같은 색)은 공통 토큰으로만 이어진다.

## Global Constraints

Tier 2 계획의 Global Constraints를 전부 상속한다. 이번 사이클에 특히 걸리는 것만 다시 적는다.

- **`'use client'`를 붙이지 않는다.** 다섯 컴포넌트 전부 훅도 상태도 없다. `pnpm build`의 `verify-use-client.mjs`가 이걸 검사한다.
- **컴포넌트끼리 import하지 않는다.** Card 계열 4개도 서로 import하지 않는다. Alert도 Icon을 import하지 않는다 — 아이콘은 소비자가 children으로 넘긴다.
- `:where()` 특이도 규약 — `.x` 뒤 조건은 전부 감싼다, `:not()` 포함.
- 스타일시트마다 `:where(.x) { font-family: var(--uikit-font-family, inherit) }` 한 줄.
- 컴포넌트 CSS에 리터럴 치수 금지, 팔레트(`--uikit-color-gray-*` 등) 직접 참조 금지. 시맨틱/스킴/컴포넌트 토큰만 읽는다.
- **`padding`은 네 롱핸드로 나눠 선언한다.** `var()`를 담은 숏핸드는 jsdom이 확장하지 못해 캐스케이드 검증이 불가능해진다. `Container.module.css:10-22`에 처방과 이유가 적혀 있다.
- **배럴 등록을 각 태스크의 완료 조건에 포함한다.** Tier 2에서 7개가 전 단계를 통과하고도 `src/index.ts`에 없어 소비자에게 도달하지 못한 사고가 있었다. 컴포넌트와 배럴이 같은 diff에 있어야 한다.
- 검증은 `pnpm test`가 아니라 `pnpm build`까지 돌려야 끝난다.
- jsdom: 진짜 롱핸드에만 단언한다. 포인터 상태(`:hover`/`:active`)는 검증 불가.
- 금지된 테스트 기법: CSS 소스 문자열 정규식 매칭, 손으로 다시 적은 셀렉터를 `Element.matches()`에 넣기, CSSOM 선언 읽기로 캐스케이드 승자를 대신하기. 셋 다 이 저장소에서 삭제된 적이 있다.

---

### Task 1: 새 토큰

**Files:** Modify `src/styles/tokens.css`

**Interfaces:**
- Consumes: 기존 `--uikit-radius-*`, `--uikit-space-*`
- Produces: Task 2·3이 읽는 컴포넌트 토큰 5개

- [ ] **Step 1: 스펙 §4의 토큰 5개를 추가한다**

`--uikit-card-radius`, `--uikit-card-padding`, `--uikit-alert-radius`, `--uikit-alert-padding`, `--uikit-alert-gap`. 값은 스펙 표 그대로. **색 토큰은 하나도 추가하지 않는다.**

기존 컴포넌트 토큰들이 어느 블록에 어떤 순서로 적혀 있는지 보고 그 관례를 따른다.

- [ ] **Step 2: `pnpm test && pnpm build` 통과**

---

### Task 2: Card / CardHeader / CardBody / CardFooter

**Files:** Create `src/components/Card/` (Card, CardHeader, CardBody, CardFooter의 tsx·css·test + stories + index), Modify `src/index.ts`

**Interfaces:**
- Consumes: Task 1의 `--uikit-card-*`, 기존 `--uikit-color-surface`/`surface-subtle`/`border`, `--uikit-shadow-md`
- Produces: `Card`/`CardHeader`/`CardBody`/`CardFooter`와 각 props 타입이 공개 API에 추가된다

**이 사이클에서 처음으로 `--uikit-shadow-*`와 `--uikit-color-surface`를 읽는 코드가 생긴다.** 지금까지 어떤 컴포넌트도 읽지 않아 실제로 동작하는지 확인된 적이 없다.

- [ ] **Step 1: 스펙 §2-1의 variant 3종을 구현한다**

`outline`(기본) / `elevated` / `filled`. 세 variant 모두 `thin solid transparent` 테두리를 깔고 색만 바꿔 크기가 흔들리지 않게 한다 — Badge와 같은 처방(`Badge.module.css:11`).

`CardVariant`는 `src/types.ts`의 `Variant`나 `BadgeVariant`를 재사용하지 않고 새로 선언한다. 이유는 스펙 §2-1에 있다.

- [ ] **Step 2: Card에는 `padding` prop을 만들지 않는다**

여백은 하위 3개가 갖는다(스펙 §2-2). `<Card><img/><CardBody>…`가 full-bleed로 동작하는지 확인한다.

- [ ] **Step 3: 하위 3개의 `padding` prop**

`SpaceToken`만 받는다. 기본값은 `--uikit-card-padding`. Container의 방식과 같다 — 미지정이면 변수를 아예 선언하지 않고 CSS 폴백으로 떨어진다. `padding={0}`과 미지정이 **달라야 한다**(`=== undefined`로 판별, truthiness 금지).

- [ ] **Step 4: 구분선**

`CardHeader`는 `border-bottom`, `CardFooter`는 `border-top`, 둘 다 기본 참. `divider={false}`로 끈다.

- [ ] **Step 5: `asChild` 4개 전부**

`<Card asChild><article>`, `<CardHeader asChild><header>`가 동작해야 한다. `'use client'`는 붙이지 않는다.

- [ ] **Step 6: 배럴 등록 — 이 태스크의 diff 안에서**

`src/index.ts`에 컴포넌트 4개와 props 타입 4개, `CardVariant`.

- [ ] **Step 7: 테스트**

variant별로 **실제로 이긴 값**을 단언한다(`background-color`, `border-*-color`, `box-shadow`는 숏핸드 확장 문제가 있는지 먼저 확인하고 판단한다). `padding={0}` vs 미지정 구분, `divider={false}`, `asChild` 4개, 배럴에서 import 가능한지.

- [ ] **Step 8: `pnpm test && pnpm build` 통과**

---

### Task 3: Alert

**Files:** Create `src/components/Alert/` (5파일), Modify `src/index.ts`

**Interfaces:**
- Consumes: Task 1의 `--uikit-alert-*`, 기존 `--uikit-scheme-*` 슬롯
- Produces: `Alert`, `AlertProps`, `AlertVariant`가 공개 API에 추가된다

- [ ] **Step 1: 스킴 배선은 Badge를 따른다**

`data-scheme={colorScheme}` + `--uikit-scheme-*` 슬롯. `Badge.module.css:59-73`과 같은 매핑. **새 색 토큰을 만들지 않는다.**

`AlertVariant`는 `'subtle' | 'outline' | 'solid'` — Badge/Tag와 같은 어휘를 **의도적으로 재사용한다**(스펙 §3-1). 다만 `BadgeVariant`를 import하지는 않는다(컴포넌트끼리 import 금지). `src/types.ts`에 공통 타입을 둘지, `Alert.tsx`에 따로 선언할지 정하고 보고한다 — `Text`/`Heading`이 `FontWeight`를 공통 파일에 둔 선례가 있다(`types.ts:40-42`).

- [ ] **Step 2: `announce` prop**

미지정 → role 없음, `'polite'` → `role="status"`, `'assertive'` → `role="alert"`. 스펙 §3-2. **`colorScheme`이 role을 좌우하지 않는다.**

- [ ] **Step 3: `title` / `icon` 슬롯**

`title`은 `<div>`로 렌더한다(`<h*>` 금지 — 이유는 스펙 §3-4). `icon`은 소비자가 넘긴 노드를 그대로 놓는다. `display: flex` + `align-items: flex-start`.

`icon`이나 `title`이 없을 때 빈 래퍼가 남아 gap이 벌어지지 않는지 확인한다.

- [ ] **Step 4: 닫기 버튼도 `onDismiss`도 만들지 않는다**

스펙 §3-3. `'use client'`를 유발하기 때문이다.

- [ ] **Step 5: 배럴 등록 — 이 태스크의 diff 안에서**

- [ ] **Step 6: 테스트**

variant × colorScheme이 실제로 다른 값을 만드는지, `announce` 3분기의 role, `title`/`icon` 없을 때의 레이아웃, 배럴 import.

- [ ] **Step 7: `pnpm test && pnpm build` 통과**

---

### Task 4: 전체 리뷰

- [ ] 다섯 컴포넌트 중 어느 것에도 `'use client'`가 없는지 — 그리고 그게 **빌드 검증으로 잡히는지**(`verify-use-client.mjs`를 신뢰하기 전에 일부러 훅을 넣어 실패하는지 확인)
- [ ] `--uikit-shadow-md`와 `--uikit-color-surface`가 **라이트/다크 양쪽에서** 실제로 다른 값으로 읽히는지. 이 토큰들은 정의된 이후 한 번도 소비된 적이 없다
- [ ] 다섯 개와 그 타입이 전부 `src/index.ts`에 있는지 — 배럴에서 실제로 import해본다
- [ ] Card 계열 4개가 서로를 import하지 않는지, Alert가 Icon/Badge를 import하지 않는지
- [ ] `padding` 롱핸드 4개 규약을 지켰는지
- [ ] 새 CSS 파일 5개가 전부 `@layer uikit` 안에 들어갔는지 (`verify-layer-uikit.mjs`)
- [ ] dist 산출물이 `Card.uikitcss.css` 형태로 나오는지 (`verify-uikitcss.mjs`)
- [ ] `pnpm test && pnpm build` 최종 통과

## 이 사이클에서 하지 않는 것

- Accordion / Collapsible, AvatarGroup
- Card의 `interactive` / `overflow: hidden` / `radius` prop
- Alert의 닫기 버튼, `onDismiss`, 기본 아이콘 세트
- `Section` 컴포넌트
- README 문서화 — 34개 중 일부만 적혀 있는 기존 문제와 함께 별도로 다룬다
