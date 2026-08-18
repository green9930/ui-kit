# 표면 그림자 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Card와 Alert에 배경색을 반영한 그림자를 넣는다. 라이트는 색조 섞은 드롭 섀도, 다크는 inset 림. 사양은 `docs/superpowers/specs/2026-08-18-surface-shadow.md`에 확정돼 있고 이 계획은 실행 순서와 검증만 정한다.

**Architecture:** 새 컴포넌트도 새 API도 없다. CSS와 토큰만 바뀐다. 공개 prop은 하나도 늘지 않는다.

## Global Constraints

표면 사이클의 Global Constraints를 그대로 상속한다. 이번에 특히 걸리는 것만 적는다.

- **기존 `--uikit-shadow-sm/md/lg/xl`을 수정하지 않는다.** 공개된 토큰이라 정의를 바꾸면 직접 읽는 소비자의 동작이 조용히 바뀐다. 새 토큰을 쌓는다.
- `:where()` 특이도 — `.x` 뒤 조건은 전부 감싼다. 소비자 `className` 오버라이드가 계속 이겨야 한다.
- 컴포넌트 CSS에 리터럴 치수 금지, 팔레트 직접 참조 금지. 단 `semantic.css`는 토큰 정의 파일이므로 팔레트 참조가 정상이다.
- 소스 순서: variant → state → 예외. 그림자 선언이 variant 규칙과 같은 속성을 다투면 순서로 승패가 갈린다.
- `box-shadow`는 **숏핸드가 아니다** — `var()`를 보존하고 캐스케이드도 정상 반영하므로 `getComputedStyle`로 단언해도 된다. 다만 선언이 없는 엘리먼트의 계산값은 `none`이 아니라 빈 문자열이다.
- `border-radius`와 `gap`은 진짜 숏핸드다. Card와 Alert는 이미 롱핸드로 쪼개져 있으므로 되돌리지 않는다.
- 검증은 `pnpm test`가 아니라 `pnpm build`까지 돌려야 끝난다.
- 금지된 테스트 기법: CSS 소스 문자열 정규식 매칭, 손으로 다시 적은 셀렉터를 `Element.matches()`에 넣기, CSSOM 선언 읽기로 캐스케이드 승자를 대신하기.
- **`color-mix`의 실제 합성 색은 jsdom에서 확인할 수 없다.** 스펙 §6이 무엇을 검증할 수 있고 무엇을 없는지 나눠 놨다. 검증 불가능한 것을 검증한 척하는 테스트를 쓰지 않는다.

---

### Task 1: 토큰 4개 + Card

**Files:** Modify `src/styles/semantic.css`, `src/components/Card/Card.module.css`, `src/components/Card/Card.test.tsx`

**Interfaces:**
- Consumes: 기존 `--uikit-color-surface`, `--uikit-card-filled-bg`
- Produces: `--uikit-shadow-tint-mix`, `--uikit-shadow-strength-sm`, `--uikit-shadow-strength-md`, `--uikit-shadow-rim`. Task 2(Alert)가 이 위에 올라간다.

- [ ] **Step 1: 토큰 4개를 `semantic.css`의 라이트/다크 두 블록에 넣는다**

값은 스펙 §3의 표 그대로. 다크에서 강도가 `0%`인 것과 라이트에서 림이 `0 0 #0000`인 것이 **서로를 꺼 주는 장치**이므로, 그 의도를 정의부 주석에 남긴다. 측정 근거(다크 검정 그림자의 천장이 0.88%)도 함께 적는다 — 이 값을 나중에 "왜 0%지?" 하고 되돌리려는 사람이 반드시 나온다.

- [ ] **Step 2: Card 세 variant에 그림자를 건다**

`outline`/`filled`은 sm, `elevated`는 md. 틴트 출처는 스펙 §4 표 그대로 — `outline`/`elevated`는 `--uikit-color-surface`, `filled`는 `--uikit-card-filled-bg`.

`elevated`는 지금 `box-shadow: var(--uikit-shadow-md)`를 읽고 있다. 이걸 새 층으로 갈아끼운다. **기존 토큰 자체는 건드리지 않는다.**

선언은 하나로 유지한다(스펙 §2) — 림과 드롭을 한 `box-shadow`에 쉼표로 잇고, 테마별 규칙을 따로 만들지 않는다.

- [ ] **Step 3: 하위 3개에는 붙이지 않는다**

`CardHeader`/`CardBody`/`CardFooter`. 스펙 §5. 안쪽 구획마다 그림자가 생기면 카드가 여러 겹으로 보인다.

- [ ] **Step 4: 테스트**

스펙 §6이 허용하는 것만 쓴다 — variant별 틴트 프로퍼티가 기대한 토큰을 가리키는지, `box-shadow`가 림과 드롭 두 층을 갖는지, 소비자 `className` 오버라이드가 여전히 이기는지(특이도 (0,1,0) 유지).

`color-mix`의 합성 결과 색을 단언하려 하지 않는다. jsdom이 풀지 못한다.

- [ ] **Step 5: `pnpm test && pnpm build` 통과**

---

### Task 2: Alert

**Files:** Modify `src/components/Alert/Alert.module.css`, `src/components/Alert/Alert.test.tsx`

**Interfaces:**
- Consumes: Task 1의 토큰 4개, 기존 `--uikit-scheme-solid-bg`
- Produces: 없음 (공개 API 변화 없음)

- [ ] **Step 1: 세 variant 전부 sm 강도로 그림자를 건다**

틴트는 **세 variant 모두 `--uikit-scheme-solid-bg`** 하나를 쓴다. variant별 실제 배경이 아니다 — 이유는 스펙 §4에 있다(`subtle`의 배경이 너무 옅어 검정에 섞으면 무채색과 구별되지 않고, 그러면 이 작업의 목적 자체가 사라진다). `outline`도 마찬가지로 적용한다.

- [ ] **Step 2: 스킴을 바꾸면 그림자 틴트도 따라오는지 확인한다**

`data-scheme`이 바뀔 때 `--uikit-scheme-solid-bg`가 바뀌므로 자동으로 따라와야 한다. 커스텀 프로퍼티 캐스케이드는 jsdom에서 정상 동작한다(표면 사이클에서 확립).

- [ ] **Step 3: 테스트**

Task 1과 같은 제약. 추가로 스킴별로 틴트가 실제로 갈리는지.

- [ ] **Step 4: `pnpm test && pnpm build` 통과**

---

### Task 3: 전체 리뷰

- [ ] 기존 `--uikit-shadow-sm/md/lg/xl`의 **정의가 그대로인지** — 이 사이클의 핵심 제약이다
- [ ] 라이트에서 림이, 다크에서 드롭이 실제로 꺼지는지. 토큰 값만으로 갈리므로 한쪽이 안 꺼지면 두 기법이 겹친다
- [ ] `elevated`가 `outline`/`filled`보다 여전히 강한지
- [ ] Storybook에 라이트/다크를 나란히 볼 수 있는 스토리가 있는지 (그림자는 토글해 보지 않으면 확인이 안 된다)
- [ ] `pnpm test && pnpm build` 최종 통과

## 이 사이클에서 하지 않는 것

- `lg`/`xl` 대응 층
- hover/active 상호작용
- Button/IconButton의 `--uikit-scheme-glow`
- 기존 shadow 토큰의 값 변경
